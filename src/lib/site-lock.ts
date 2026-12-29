// Keeps the hosted site behind a password until the owner launches it.

export const LOCK_COOKIE = "postrooted_preview";
export const UNLOCK_PATH = "/unlock";
const MIN_PASSWORD = 12;
const MAX_WRONG = 30;
const WINDOW_MS = 10 * 60 * 1000;
// The host's health check, plus webhooks that verify their own signatures.
const OPEN_PATHS = new Set(["/api/health", "/api/billing/webhook", "/api/email/webhook"]);

type Env = Record<string, string | undefined>;

/** On Render the site stays locked unless SITE_PUBLIC=1, even if the password is missing. */
export function siteLock(env: Env): { locked: boolean; password: string | null } {
  const password = env.SITE_PASSWORD?.trim() ?? "";
  const locked = env.SITE_PUBLIC?.trim() !== "1" && (password !== "" || env.RENDER === "true");
  return { locked, password: password.length >= MIN_PASSWORD ? password : null };
}

export function isOpenPath(pathname: string): boolean {
  return OPEN_PATHS.has(pathname);
}

/** The cookie holds this, never the password. A new password makes old cookies useless. */
export async function unlockToken(password: string): Promise<string> {
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, text.encode("postrooted-preview"));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

let wrong: number[] = [];

export function tooManyWrong(now = Date.now()): boolean {
  wrong = wrong.filter((at) => now - at < WINDOW_MS);
  return wrong.length >= MAX_WRONG;
}

export function countWrong(now = Date.now()): void {
  wrong.push(now);
}

export function lockPage(message = "", ready = true): string {
  const form = ready
    ? `<form method="post" action="${UNLOCK_PATH}"><label for="password">Password</label><input id="password" name="password" type="password" required autofocus autocomplete="current-password"><button type="submit">Open the site</button></form>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>PostRooted</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f1eee6;color:#1c1a17;font:16px/1.5 system-ui,sans-serif}
main{box-sizing:border-box;width:min(92vw,24rem);padding:2rem;background:#fffdf8;border:1px solid #ddd7c9;border-radius:1rem}
h1{margin:0;font:600 1.75rem Georgia,serif}p{margin:.5rem 0 0;color:#5f5a50}p[role=alert]{color:#9b2c1f}
form{display:grid;gap:.5rem;margin-top:1.5rem}input,button{font:inherit;padding:.65rem .8rem;border-radius:.5rem}
input{border:1px solid #bdb6a6;background:#fff}button{border:0;background:#376a4b;color:#fff;cursor:pointer}
</style></head><body><main><h1>PostRooted</h1><p>This site is not open yet.</p>${message ? `<p role="alert">${message}</p>` : ""}${form}</main></body></html>`;
}
