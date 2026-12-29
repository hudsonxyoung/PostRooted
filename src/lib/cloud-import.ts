import { decryptSecret, encryptSecret } from "./crypto-store";
import { sql, sqlOne } from "./db";
import { appPublicUrl } from "./public-url";

export type CloudProvider = "google-photos" | "google-drive" | "dropbox";

export function cloudConfigured(provider: CloudProvider): boolean {
  if (provider === "dropbox") return Boolean(process.env.DROPBOX_APP_KEY?.trim());
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function cloudCallback(provider: CloudProvider): string {
  const base = appPublicUrl() || "http://127.0.0.1:3000";
  return `${base}/api/cloud/${provider}/callback`;
}

export async function saveCloudToken(businessId: string, provider: CloudProvider, access: string, refresh: string | null, expiresIn?: number) {
  await sql(
    `insert into cloud_connections (business_id, provider, access_token, refresh_token, expires_at)
     values ($1,$2,$3,$4,$5)
     on conflict (business_id, provider) do update
       set access_token = excluded.access_token,
           refresh_token = coalesce(excluded.refresh_token, cloud_connections.refresh_token),
           expires_at = excluded.expires_at`,
    [
      businessId,
      provider,
      await encryptSecret(access),
      refresh ? await encryptSecret(refresh) : null,
      expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    ],
  );
}

export async function cloudAccessToken(businessId: string, provider: CloudProvider): Promise<string | null> {
  const row = await sqlOne<{ access_token: string }>(
    "select access_token from cloud_connections where business_id = $1 and provider = $2",
    [businessId, provider],
  );
  return decryptSecret(row?.access_token ?? null);
}

export function allowedDownloadHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname;
    return (
      host === "dl.dropboxusercontent.com" ||
      host.endsWith(".dropboxusercontent.com") ||
      host === "www.dropbox.com" ||
      host.endsWith(".googleusercontent.com") ||
      host === "photospicker.googleapis.com"
    );
  } catch {
    return false;
  }
}
