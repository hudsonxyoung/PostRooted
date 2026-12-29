import { decryptSecret } from "./crypto-store";
import { sql, sqlOne } from "./db";
import { appPublicUrl } from "./public-url";
import { cloudCallback, saveCloudToken, type CloudProvider } from "./cloud-import";

export function isCloudProvider(value: string): value is CloudProvider {
  return value === "google-photos" || value === "google-drive" || value === "dropbox";
}

export function cloudOauthReady(provider: CloudProvider): { ok: boolean; reason?: string } {
  if (provider === "dropbox") {
    if (!process.env.DROPBOX_APP_KEY?.trim() || !process.env.DROPBOX_APP_SECRET?.trim()) {
      return { ok: false, reason: "Dropbox is not configured. Add DROPBOX_APP_KEY and DROPBOX_APP_SECRET." };
    }
  } else if (!process.env.GOOGLE_CLIENT_ID?.trim() || !process.env.GOOGLE_CLIENT_SECRET?.trim()) {
    return { ok: false, reason: "Google is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." };
  }
  if (provider === "google-drive" && !process.env.GOOGLE_PICKER_API_KEY?.trim()) {
    return { ok: false, reason: "Google Drive is not configured. Add GOOGLE_PICKER_API_KEY." };
  }
  if (!appPublicUrl() && process.env.NODE_ENV === "production") {
    return { ok: false, reason: "APP_PUBLIC_URL is not set, so the cloud callback URL cannot be built." };
  }
  return { ok: true };
}

export function cloudAuthorizeUrl(provider: CloudProvider, state: string): string {
  const redirect = cloudCallback(provider);
  if (provider === "dropbox") {
    const params = new URLSearchParams({
      client_id: process.env.DROPBOX_APP_KEY?.trim() ?? "",
      redirect_uri: redirect,
      response_type: "code",
      token_access_type: "offline",
      state,
    });
    return `https://www.dropbox.com/oauth2/authorize?${params}`;
  }
  const scope =
    provider === "google-photos"
      ? "https://www.googleapis.com/auth/photospicker.mediaitems.readonly"
      : "https://www.googleapis.com/auth/drive.readonly";
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
    redirect_uri: redirect,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope,
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function exchangeCloudCode(provider: CloudProvider, code: string): Promise<{ access: string; refresh: string | null; expiresIn?: number }> {
  const redirect = cloudCallback(provider);
  if (provider === "dropbox") {
    const body = await readJson(
      await fetch("https://api.dropboxapi.com/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          grant_type: "authorization_code",
          client_id: process.env.DROPBOX_APP_KEY?.trim() ?? "",
          client_secret: process.env.DROPBOX_APP_SECRET?.trim() ?? "",
          redirect_uri: redirect,
        }),
      }),
    );
    if (typeof body.access_token !== "string") throw new Error("Dropbox did not return an access token.");
    return {
      access: body.access_token,
      refresh: typeof body.refresh_token === "string" ? body.refresh_token : null,
      expiresIn: typeof body.expires_in === "number" ? body.expires_in : undefined,
    };
  }
  const body = await readJson(
    await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        grant_type: "authorization_code",
        client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "",
        redirect_uri: redirect,
      }),
    }),
  );
  if (typeof body.access_token !== "string") throw new Error("Google did not return an access token.");
  return {
    access: body.access_token,
    refresh: typeof body.refresh_token === "string" ? body.refresh_token : null,
    expiresIn: typeof body.expires_in === "number" ? body.expires_in : undefined,
  };
}

export async function usableCloudToken(businessId: string, provider: CloudProvider): Promise<string | null> {
  const row = await sqlOne<{ access_token: string; refresh_token: string | null; expires_at: string | null }>(
    "select access_token, refresh_token, expires_at from cloud_connections where business_id = $1 and provider = $2",
    [businessId, provider],
  );
  if (!row) return null;
  const { reencryptSecret } = await import("./crypto-store");
  const upgradedAccess = await reencryptSecret(row.access_token);
  const upgradedRefresh = await reencryptSecret(row.refresh_token);
  if (upgradedAccess !== row.access_token || upgradedRefresh !== row.refresh_token) {
    await sql(
      `update cloud_connections set access_token = $3, refresh_token = $4
       where business_id = $1 and provider = $2
         and access_token is not distinct from $5
         and refresh_token is not distinct from $6`,
      [businessId, provider, upgradedAccess, upgradedRefresh, row.access_token, row.refresh_token],
    );
  }
  const access = await decryptSecret(upgradedAccess);
  const expires = row.expires_at ? new Date(row.expires_at).getTime() : 0;
  if (access && (!expires || expires - Date.now() > 60_000)) return access;
  const refresh = await decryptSecret(upgradedRefresh);
  if (!refresh) return access;
  const next = await refreshCloudToken(provider, refresh);
  await saveCloudToken(businessId, provider, next.access, next.refresh ?? refresh, next.expiresIn);
  return next.access;
}

async function refreshCloudToken(provider: CloudProvider, refresh: string) {
  if (provider === "dropbox") {
    const body = await readJson(
      await fetch("https://api.dropboxapi.com/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refresh,
          client_id: process.env.DROPBOX_APP_KEY?.trim() ?? "",
          client_secret: process.env.DROPBOX_APP_SECRET?.trim() ?? "",
        }),
      }),
    );
    if (typeof body.access_token !== "string") throw new Error("Dropbox could not refresh the connection.");
    return { access: body.access_token, refresh: null as string | null, expiresIn: typeof body.expires_in === "number" ? body.expires_in : undefined };
  }
  const body = await readJson(
    await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refresh,
        client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "",
      }),
    }),
  );
  if (typeof body.access_token !== "string") throw new Error("Google could not refresh the connection.");
  return { access: body.access_token, refresh: null as string | null, expiresIn: typeof body.expires_in === "number" ? body.expires_in : undefined };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof body.error_description === "string" ? body.error_description : typeof body.error === "string" ? body.error : "The cloud provider rejected the request.";
    throw new Error(message);
  }
  return body;
}

export async function cloudConnected(businessId: string): Promise<Record<CloudProvider, boolean>> {
  const rows = await sql<{ provider: string }>("select provider from cloud_connections where business_id = $1", [businessId]);
  const set = new Set(rows.map((row) => row.provider));
  return {
    "google-photos": set.has("google-photos"),
    "google-drive": set.has("google-drive"),
    dropbox: set.has("dropbox"),
  };
}
