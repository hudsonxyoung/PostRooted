import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { countWrong, isOpenPath, LOCK_COOKIE, lockPage, sameToken, siteLock, tooManyWrong, UNLOCK_PATH, unlockToken } from "@/lib/site-lock";

const PLAIN_FILE = /^\/_next\/image|\.(?:png|jpg|jpeg|gif|webp|ico|mp4|svg)$/;
const MONTH = 30 * 24 * 60 * 60;

function locked(status: number, message = "", ready = true): NextResponse {
  return new NextResponse(lockPage(message, ready), {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

/** Returns the password screen, or null when this visitor may see the site. */
async function checkLock(request: NextRequest): Promise<NextResponse | null> {
  const lock = siteLock(process.env);
  if (!lock.locked || isOpenPath(request.nextUrl.pathname)) return null;
  if (!lock.password) return locked(503, "The owner needs to set a password of at least 12 characters.", false);
  const expected = await unlockToken(lock.password);
  if (request.method === "POST" && request.nextUrl.pathname === UNLOCK_PATH) {
    if (tooManyWrong()) return locked(429, "Too many tries. Please wait 10 minutes.");
    const form = await request.formData().catch(() => null);
    const given = String(form?.get("password") ?? "").trim().slice(0, 200);
    if (!given || !sameToken(await unlockToken(given), expected)) {
      countWrong();
      return locked(401, "That password didn't work.");
    }
    const response = NextResponse.redirect(new URL("/", request.url), { status: 303, headers: { "cache-control": "no-store" } });
    response.cookies.set(LOCK_COOKIE, expected, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MONTH,
    });
    return response;
  }
  return sameToken(request.cookies.get(LOCK_COOKIE)?.value ?? "", expected) ? null : locked(401);
}

export async function middleware(request: NextRequest) {
  const lockResponse = await checkLock(request);
  if (lockResponse) return lockResponse;
  if (PLAIN_FILE.test(request.nextUrl.pathname)) return NextResponse.next();
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static).*)"],
};
