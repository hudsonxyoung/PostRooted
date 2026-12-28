import { sql, sqlOne } from "@/lib/db";
import { readEmailToken, suppress } from "@/lib/email";
import { id } from "@/lib/ids";

async function unsubscribe(token: string): Promise<boolean> {
  const sendId = await readEmailToken(token);
  if (!sendId || sendId.startsWith("test_")) return Boolean(sendId);
  const send = await sqlOne<{ id: string; business_id: string; campaign_id: string; email: string }>(
    "select id, business_id, campaign_id, email from email_sends where id = $1",
    [sendId],
  );
  if (!send) return false;
  await suppress(send.business_id, send.email, "unsubscribe");
  await sql("update email_sends set unsubscribed_at = coalesce(unsubscribed_at, now()) where id = $1", [send.id]);
  await sql(
    "insert into email_events (id, business_id, campaign_id, send_id, kind) values ($1, $2, $3, $4, 'unsubscribe')",
    [id("evt"), send.business_id, send.campaign_id, send.id],
  );
  return true;
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") || url.searchParams.get("token") || "");
  const ok = token ? await unsubscribe(token) : false;
  if (!ok) return new Response("This unsubscribe link is not valid.", { status: 400 });
  return new Response("You are unsubscribed.", { status: 200, headers: { "content-type": "text/plain" } });
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  return Response.redirect(new URL(`/u/${encodeURIComponent(token)}`, request.url));
}
