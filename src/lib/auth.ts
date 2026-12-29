import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ready, sql, sqlOne } from "./db";
import { id } from "./ids";

const COOKIE = "postrooted_session";
const LEGACY_COOKIE = "sprout_session";
const SESSION_DAYS = 14;

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

export type BusinessContext = {
  user: SessionUser;
  business: {
    id: string;
    name: string;
    slug: string;
    website: string | null;
    timezone: string;
    plan: string | null;
    plan_status: string;
    plan_past_due_at: string | null;
    conversion_key: string;
    report_token: string;
  };
  role: string;
  demo: boolean;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sql("insert into sessions (id, user_id, expires_at) values ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires.toISOString(),
  ]);
  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value || jar.get(LEGACY_COOKIE)?.value;
  if (token) {
    await sql("delete from sessions where id = $1", [hashToken(token)]);
  }
  jar.delete(COOKIE);
  jar.delete(LEGACY_COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  await ready();
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value || jar.get(LEGACY_COOKIE)?.value;
  if (!token) return null;
  const row = await sqlOne<SessionUser & { expires_at: string }>(
    `select u.id, u.email, u.name, s.expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.id = $1`,
    [hashToken(token)],
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql("delete from sessions where id = $1", [hashToken(token)]);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name };
}

export async function requireBusiness(): Promise<BusinessContext> {
  const user = await currentUser();
  if (!user) {
    throw new AuthError("Sign in to continue.");
  }
  const row = await sqlOne<BusinessContext["business"] & { role: string; is_demo: boolean }>(
    `select b.id, b.name, b.slug, b.website, b.timezone, b.plan, b.plan_status, b.plan_past_due_at,
            b.conversion_key, b.report_token, b.is_demo, m.role
     from memberships m
     join businesses b on b.id = m.business_id
     where m.user_id = $1
     order by m.created_at asc
     limit 1`,
    [user.id],
  );
  if (!row) throw new AuthError("No business is linked to this account.");
  const demo = row.role === "demo" || row.is_demo;
  return {
    user,
    role: demo ? "demo" : row.role,
    demo,
    business: {
      id: row.id,
      name: row.name,
      slug: row.slug,
      website: row.website,
      timezone: row.timezone,
      plan: row.plan,
      plan_status: row.plan_status,
      plan_past_due_at: row.plan_past_due_at,
      conversion_key: demo ? "" : row.conversion_key,
      report_token: demo ? "" : row.report_token,
    },
  };
}

export function assertWritable(ctx: BusinessContext): void {
  if (!ctx.business.id) {
    throw new AuthError("No business is linked to this account.");
  }
}

export function demoAddressAllowed(email: string): boolean {
  return email.endsWith(".example") || email.endsWith("@example.com") || email.endsWith(".invalid");
}

export function assertCanImportMedia(ctx: BusinessContext): void {
  if (ctx.demo || ctx.role === "demo" || ctx.role === "owner" || ctx.role === "admin" || ctx.role === "member" || ctx.role === "editor") {
    return;
  }
  throw new AuthError("Only people who can create or edit posts can import from a connected library.", 403);
}

export function assertOwnerControls(ctx: BusinessContext): void {
  if (ctx.demo || ctx.role === "demo") {
    throw new AuthError("Demo mode cannot change plans, teammates, or connected accounts.", 403);
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return base || "business";
}

export async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  for (let i = 0; i < 20; i += 1) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const existing = await sqlOne("select id from businesses where slug = $1", [slug]);
    if (!existing) return slug;
  }
  return `${base}-${id("s").slice(-6)}`;
}
