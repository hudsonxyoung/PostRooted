import { createHmac, timingSafeEqual } from "node:crypto";
import { ready, sql } from "@/lib/db";
import { id } from "@/lib/ids";
import { appPublicUrl } from "@/lib/public-url";

function decodeBase64Url(value: string): Buffer {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

export async function POST(request: Request) {
  await ready();
  const secret = process.env.META_APP_SECRET?.trim() ?? "";
  if (!secret) return Response.json({ error: "Meta is not configured." }, { status: 501 });
  const form = await request.formData().catch(() => null);
  const signed = String(form?.get("signed_request") ?? "");
  const [sig, payload] = signed.split(".");
  if (!sig || !payload) return Response.json({ error: "Missing signed request." }, { status: 400 });
  const expected = createHmac("sha256", secret).update(payload).digest();
  const given = decodeBase64Url(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return Response.json({ error: "Invalid signed request." }, { status: 400 });
  }
  const data = JSON.parse(decodeBase64Url(payload).toString("utf8")) as { user_id?: string };
  const providerUserId = data.user_id?.trim() ?? "";
  if (!providerUserId) return Response.json({ error: "Missing user id." }, { status: 400 });

  await sql(
    `delete from follower_snapshots
     where social_account_id in (select id from social_accounts where provider_user_id = $1)`,
    [providerUserId],
  );
  await sql(
    `update post_targets set social_account_id = null
     where social_account_id in (select id from social_accounts where provider_user_id = $1)`,
    [providerUserId],
  );
  await sql(`delete from social_accounts where provider_user_id = $1`, [providerUserId]);
  const confirmation = id("del");
  await sql(
    `insert into data_deletion_requests (confirmation_code, provider_user_id, status, completed_at)
     values ($1,$2,'completed', now())`,
    [confirmation, providerUserId],
  );
  const base = appPublicUrl() || new URL(request.url).origin;
  return Response.json({
    url: `${base}/data-deletion/status?code=${encodeURIComponent(confirmation)}`,
    confirmation_code: confirmation,
  });
}
