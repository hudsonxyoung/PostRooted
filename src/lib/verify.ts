import { createHash, randomBytes } from "node:crypto";
import { sql, sqlOne } from "./db";
import { sendProviderEmail, sharedFromAddress } from "./email-provider";
import { appPublicUrl } from "./public-url";
import type { BusinessContext } from "./auth";

export const UNVERIFIED_UPLOAD_BYTES = 5 * 1024 * 1024;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function userIsVerified(userId: string): Promise<boolean> {
  const row = await sqlOne<{ email_verified_at: string | null; is_demo: boolean }>(
    "select email_verified_at, is_demo from users where id = $1",
    [userId],
  );
  return Boolean(row?.is_demo || row?.email_verified_at);
}

export async function requireVerified(ctx: BusinessContext): Promise<Response | null> {
  if (ctx.demo || (await userIsVerified(ctx.user.id))) return null;
  return Response.json(
    { error: "Verify your email before using this feature. Check your inbox, or resend the verification email from Settings." },
    { status: 403 },
  );
}

export async function issueVerification(userId: string, email: string): Promise<"sent" | "locked"> {
  const token = randomBytes(24).toString("base64url");
  await sql("delete from email_verify_tokens where user_id = $1", [userId]);
  await sql(
    "insert into email_verify_tokens (token_hash, user_id, expires_at) values ($1, $2, now() + interval '2 days')",
    [hashToken(token), userId],
  );
  if (!process.env.RESEND_API_KEY?.trim()) return "locked";
  const base = appPublicUrl() || "http://127.0.0.1:3000";
  await sendProviderEmail({
    from: sharedFromAddress(),
    to: email,
    subject: "Verify your PostRooted email",
    html: `<p>Confirm this email to use publishing, uploads, connected accounts, campaigns, and signed-in Ashlyn answers.</p><p><a href="${base}/verify-email?token=${encodeURIComponent(token)}">Verify email</a></p>`,
    headers: {},
    tags: [{ name: "kind", value: "verify" }],
  });
  return "sent";
}

export async function consumeVerification(token: string): Promise<boolean> {
  const row = await sqlOne<{ user_id: string }>(
    "select user_id from email_verify_tokens where token_hash = $1 and expires_at > now()",
    [hashToken(token)],
  );
  if (!row) return false;
  await sql("update users set email_verified_at = now() where id = $1", [row.user_id]);
  await sql("delete from email_verify_tokens where user_id = $1", [row.user_id]);
  return true;
}

export function contactConfirmHash(token: string): string {
  return hashToken(token);
}
