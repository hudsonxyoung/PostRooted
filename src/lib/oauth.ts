import { createHash, randomBytes } from "node:crypto";
import { encryptSecret, decryptSecret } from "./crypto-store";
import { sql, sqlOne } from "./db";
import { id, token } from "./ids";
import { appPublicUrl, callbackUrl } from "./public-url";
import { credentialsPresent, type PlatformId } from "./platforms";

export type OAuthChoice = {
  externalId: string;
  handle: string;
  name: string;
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: string | null;
  providerUserId?: string | null;
};

type TokenSet = {
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: string | null;
  providerUserId?: string | null;
};

function metaId(): string {
  return process.env.META_APP_ID?.trim() ?? "";
}
function metaSecret(): string {
  return process.env.META_APP_SECRET?.trim() ?? "";
}

export function oauthReady(platform: PlatformId): { ok: boolean; reason?: string } {
  if (!credentialsPresent(platform)) return { ok: false, reason: `${platform} is not configured. Add its developer app keys first.` };
  if (!appPublicUrl()) return { ok: false, reason: "APP_PUBLIC_URL is not set, so the OAuth callback URL cannot be built." };
  return { ok: true };
}

export function authorizeUrl(platform: PlatformId, state: string, codeChallenge?: string): string {
  const redirect = callbackUrl(platform);
  if (platform === "facebook" || platform === "instagram") {
    const scopes =
      platform === "instagram"
        ? "pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish,instagram_manage_insights,business_management"
        : "pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_metadata,business_management";
    const params = new URLSearchParams({
      client_id: metaId(),
      redirect_uri: redirect,
      state,
      response_type: "code",
      scope: scopes,
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params}`;
  }
  if (platform === "tiktok") {
    const params = new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY?.trim() ?? "",
      redirect_uri: redirect,
      state,
      response_type: "code",
      scope: "user.info.basic,video.publish,video.upload",
    });
    return `https://www.tiktok.com/v2/auth/authorize/?${params}`;
  }
  if (platform === "google") {
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
      redirect_uri: redirect,
      state,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      scope: "https://www.googleapis.com/auth/business.manage",
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }
  if (platform === "linkedin") {
    const params = new URLSearchParams({
      client_id: process.env.LINKEDIN_CLIENT_ID?.trim() ?? "",
      redirect_uri: redirect,
      state,
      response_type: "code",
      scope: "openid profile w_organization_social r_organization_social",
    });
    return `https://www.linkedin.com/oauth/v2/authorization?${params}`;
  }
  const params = new URLSearchParams({
    client_id: process.env.X_CLIENT_ID?.trim() ?? "",
    redirect_uri: redirect,
    state,
    response_type: "code",
    scope: "tweet.read tweet.write users.read offline.access media.write",
    code_challenge: codeChallenge ?? "",
    code_challenge_method: "S256",
  });
  return `https://twitter.com/i/oauth2/authorize?${params}`;
}

export function createPkce(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { raw: text.slice(0, 300) };
  }
}

function expiryFromSeconds(value: unknown): string | null {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return new Date(Date.now() + seconds * 1000).toISOString();
}

export async function exchangeCode(platform: PlatformId, code: string, verifier?: string | null): Promise<TokenSet> {
  const redirect = callbackUrl(platform);
  if (platform === "facebook" || platform === "instagram") {
    const params = new URLSearchParams({
      client_id: metaId(),
      client_secret: metaSecret(),
      redirect_uri: redirect,
      code,
    });
    const short = await readJson(await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${params}`));
    if (typeof short.access_token !== "string") throw new Error("Meta did not return an access token.");
    const longParams = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: metaId(),
      client_secret: metaSecret(),
      fb_exchange_token: short.access_token,
    });
    const longLived = await readJson(await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${longParams}`));
    const accessToken = typeof longLived.access_token === "string" ? longLived.access_token : short.access_token;
    const me = await readJson(await fetch(`https://graph.facebook.com/v21.0/me?fields=id&access_token=${encodeURIComponent(accessToken)}`));
    return {
      accessToken,
      expiresAt: expiryFromSeconds(longLived.expires_in ?? short.expires_in),
      providerUserId: typeof me.id === "string" ? me.id : null,
    };
  }
  if (platform === "tiktok") {
    const body = await readJson(
      await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_key: process.env.TIKTOK_CLIENT_KEY?.trim() ?? "",
          client_secret: process.env.TIKTOK_CLIENT_SECRET?.trim() ?? "",
          code,
          grant_type: "authorization_code",
          redirect_uri: redirect,
        }),
      }),
    );
    if (typeof body.access_token !== "string") throw new Error("TikTok did not return an access token.");
    return {
      accessToken: body.access_token,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
      expiresAt: expiryFromSeconds(body.expires_in),
      providerUserId: typeof body.open_id === "string" ? body.open_id : null,
    };
  }
  if (platform === "google") {
    const body = await readJson(
      await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
          client_secret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "",
          code,
          grant_type: "authorization_code",
          redirect_uri: redirect,
        }),
      }),
    );
    if (typeof body.access_token !== "string") throw new Error("Google did not return an access token.");
    return {
      accessToken: body.access_token,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
      expiresAt: expiryFromSeconds(body.expires_in),
    };
  }
  if (platform === "linkedin") {
    const body = await readJson(
      await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirect,
          client_id: process.env.LINKEDIN_CLIENT_ID?.trim() ?? "",
          client_secret: process.env.LINKEDIN_CLIENT_SECRET?.trim() ?? "",
        }),
      }),
    );
    if (typeof body.access_token !== "string") throw new Error("LinkedIn did not return an access token.");
    return {
      accessToken: body.access_token,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
      expiresAt: expiryFromSeconds(body.expires_in),
    };
  }
  const basic = Buffer.from(`${process.env.X_CLIENT_ID?.trim() ?? ""}:${process.env.X_CLIENT_SECRET?.trim() ?? ""}`).toString("base64");
  const body = await readJson(
    await fetch("https://api.x.com/2/oauth2/token", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        authorization: `Basic ${basic}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirect,
        code_verifier: verifier ?? "",
      }),
    }),
  );
  if (typeof body.access_token !== "string") throw new Error("X did not return an access token.");
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : null,
    expiresAt: expiryFromSeconds(body.expires_in),
  };
}

export async function listChoices(platform: PlatformId, tokens: TokenSet): Promise<OAuthChoice[]> {
  if (platform === "facebook" || platform === "instagram") {
    const body = await readJson(
      await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${encodeURIComponent(tokens.accessToken)}`,
      ),
    );
    const rows = Array.isArray(body.data) ? body.data : [];
    const choices: OAuthChoice[] = [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const page = row as Record<string, unknown>;
      if (platform === "facebook" && typeof page.id === "string" && typeof page.access_token === "string") {
        choices.push({
          externalId: page.id,
          handle: typeof page.name === "string" ? page.name : page.id,
          name: typeof page.name === "string" ? page.name : page.id,
          accessToken: page.access_token,
          expiresAt: tokens.expiresAt,
          providerUserId: tokens.providerUserId,
        });
      }
      const ig = page.instagram_business_account;
      if (platform === "instagram" && ig && typeof ig === "object") {
        const account = ig as Record<string, unknown>;
        if (typeof account.id === "string" && typeof page.access_token === "string") {
          choices.push({
            externalId: account.id,
            handle: typeof account.username === "string" ? account.username : account.id,
            name: typeof page.name === "string" ? page.name : account.id,
            accessToken: page.access_token,
            expiresAt: tokens.expiresAt,
            providerUserId: tokens.providerUserId,
          });
        }
      }
    }
    return choices;
  }
  if (platform === "tiktok") {
    const body = await readJson(
      await fetch("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username", {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      }),
    );
    const user = ((body.data as { user?: Record<string, unknown> } | undefined)?.user ?? {}) as Record<string, unknown>;
    const externalId = typeof user.open_id === "string" ? user.open_id : tokens.providerUserId ?? "tiktok";
    return [{
      externalId,
      handle: typeof user.username === "string" ? user.username : externalId,
      name: typeof user.display_name === "string" ? user.display_name : "TikTok",
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
      providerUserId: externalId,
    }];
  }
  if (platform === "google") {
    const accountsBody = await readJson(
      await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      }),
    );
    const accounts = Array.isArray(accountsBody.accounts) ? accountsBody.accounts : [];
    const choices: OAuthChoice[] = [];
    for (const account of accounts) {
      if (!account || typeof account !== "object") continue;
      const name = (account as { name?: string }).name;
      if (!name) continue;
      const locationsBody = await readJson(
        await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${name}/locations?readMask=name,title`, {
          headers: { authorization: `Bearer ${tokens.accessToken}` },
        }),
      );
      const locations = Array.isArray(locationsBody.locations) ? locationsBody.locations : [];
      for (const location of locations) {
        if (!location || typeof location !== "object") continue;
        const loc = location as { name?: string; title?: string };
        if (!loc.name) continue;
        choices.push({
          externalId: loc.name,
          handle: loc.title ?? loc.name,
          name: loc.title ?? loc.name,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: tokens.expiresAt,
        });
      }
    }
    return choices;
  }
  if (platform === "linkedin") {
    const body = await readJson(
      await fetch("https://api.linkedin.com/v2/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&projection=(elements*(organization~(id,localizedName)))", {
        headers: { authorization: `Bearer ${tokens.accessToken}` },
      }),
    );
    const elements = Array.isArray(body.elements) ? body.elements : [];
    return elements.flatMap((element) => {
      if (!element || typeof element !== "object") return [];
      const org = (element as { "organization~"?: { id?: number | string; localizedName?: string } })["organization~"];
      if (!org?.id) return [];
      const externalId = `urn:li:organization:${org.id}`;
      return [{
        externalId,
        handle: org.localizedName ?? String(org.id),
        name: org.localizedName ?? String(org.id),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
      }];
    });
  }
  const me = await readJson(
    await fetch("https://api.x.com/2/users/me", { headers: { authorization: `Bearer ${tokens.accessToken}` } }),
  );
  const user = (me.data ?? {}) as { id?: string; username?: string; name?: string };
  if (!user.id) return [];
  return [{
    externalId: user.id,
    handle: user.username ?? user.id,
    name: user.name ?? user.username ?? "X",
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: tokens.expiresAt,
    providerUserId: user.id,
  }];
}

export async function saveConnectedAccount(businessId: string, platform: PlatformId, choice: OAuthChoice): Promise<void> {
  const access = await encryptSecret(choice.accessToken);
  const refresh = choice.refreshToken ? await encryptSecret(choice.refreshToken) : null;
  const existing = await sqlOne<{ id: string }>(
    "select id from social_accounts where business_id = $1 and platform = $2 and external_id = $3",
    [businessId, platform, choice.externalId],
  );
  if (existing) {
    await sql(
      `update social_accounts
       set handle = $2, display_name = $3, mode = 'live', status = 'connected', external_id = $4,
           access_token = $5, refresh_token = $6, token_expires_at = $7, provider_user_id = $8
       where id = $1`,
      [existing.id, choice.handle, choice.name, choice.externalId, access, refresh, choice.expiresAt ?? null, choice.providerUserId ?? null],
    );
    return;
  }
  await sql(
    `insert into social_accounts
      (id, business_id, platform, handle, display_name, mode, status, external_id, access_token, refresh_token, token_expires_at, provider_user_id, followers)
     values ($1,$2,$3,$4,$5,'live','connected',$6,$7,$8,$9,$10,0)`,
    [id("acc"), businessId, platform, choice.handle, choice.name, choice.externalId, access, refresh, choice.expiresAt ?? null, choice.providerUserId ?? null],
  );
}

export async function refreshAccessToken(platform: PlatformId, refreshToken: string): Promise<TokenSet | null> {
  if (platform === "facebook" || platform === "instagram") return null;
  if (platform === "tiktok") {
    const body = await readJson(
      await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_key: process.env.TIKTOK_CLIENT_KEY?.trim() ?? "",
          client_secret: process.env.TIKTOK_CLIENT_SECRET?.trim() ?? "",
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      }),
    );
    if (typeof body.access_token !== "string") return null;
    return {
      accessToken: body.access_token,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : refreshToken,
      expiresAt: expiryFromSeconds(body.expires_in),
    };
  }
  if (platform === "google") {
    const body = await readJson(
      await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID?.trim() ?? "",
          client_secret: process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "",
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      }),
    );
    if (typeof body.access_token !== "string") return null;
    return { accessToken: body.access_token, refreshToken, expiresAt: expiryFromSeconds(body.expires_in) };
  }
  if (platform === "linkedin") {
    const body = await readJson(
      await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
          client_id: process.env.LINKEDIN_CLIENT_ID?.trim() ?? "",
          client_secret: process.env.LINKEDIN_CLIENT_SECRET?.trim() ?? "",
        }),
      }),
    );
    if (typeof body.access_token !== "string") return null;
    return {
      accessToken: body.access_token,
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : refreshToken,
      expiresAt: expiryFromSeconds(body.expires_in),
    };
  }
  const basic = Buffer.from(`${process.env.X_CLIENT_ID?.trim() ?? ""}:${process.env.X_CLIENT_SECRET?.trim() ?? ""}`).toString("base64");
  const body = await readJson(
    await fetch("https://api.x.com/2/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${basic}` },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
    }),
  );
  if (typeof body.access_token !== "string") return null;
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : refreshToken,
    expiresAt: expiryFromSeconds(body.expires_in),
  };
}

export async function usableAccessToken(accountId: string): Promise<string | null> {
  const row = await sqlOne<{
    platform: PlatformId;
    access_token: string | null;
    refresh_token: string | null;
    token_expires_at: string | null;
  }>("select platform, access_token, refresh_token, token_expires_at from social_accounts where id = $1", [accountId]);
  if (!row) return null;
  const access = await decryptSecret(row.access_token);
  const expires = row.token_expires_at ? new Date(row.token_expires_at).getTime() : 0;
  const refresh = await decryptSecret(row.refresh_token);
  const { reencryptSecret } = await import("./crypto-store");
  const nextAccess = await reencryptSecret(row.access_token);
  const nextRefresh = await reencryptSecret(row.refresh_token);
  if (nextAccess !== row.access_token || nextRefresh !== row.refresh_token) {
    await sql(
      `update social_accounts set access_token = $2, refresh_token = $3
       where id = $1 and access_token is not distinct from $4 and refresh_token is not distinct from $5`,
      [accountId, nextAccess, nextRefresh, row.access_token, row.refresh_token],
    );
  }
  if (access && (!expires || expires - Date.now() > 60_000)) return access;
  if (!refresh) return access;
  const next = await refreshAccessToken(row.platform, refresh);
  if (!next) return access;
  await sql(
    "update social_accounts set access_token = $2, refresh_token = $3, token_expires_at = $4 where id = $1",
    [
      accountId,
      await encryptSecret(next.accessToken),
      next.refreshToken ? await encryptSecret(next.refreshToken) : row.refresh_token,
      next.expiresAt ?? null,
    ],
  );
  return next.accessToken;
}

export function newOAuthState(): string {
  return token(24);
}
