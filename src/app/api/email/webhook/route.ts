import { sql, sqlOne } from "@/lib/db";
import { suppress } from "@/lib/email";
import { verifyResendWebhook } from "@/lib/email-provider";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  const payload = await request.text();
  if (!verifyResendWebhook(payload, request.headers)) {
    return Response.json({ error: "Invalid webhook." }, { status: 400 });
  }
  const event = JSON.parse(payload) as {
    type?: string;
    data?: { email_id?: string; to?: string[] | string };
  };
  const providerId = event.data?.email_id;
  if (!providerId) return Response.json({ ok: true });
  const send = await sqlOne<{ id: string; business_id: string; campaign_id: string; email: string }>(
    "select id, business_id, campaign_id, email from email_sends where provider_id = $1",
    [providerId],
  );
  if (!send) return Response.json({ ok: true });

  const kind = event.type ?? "";
  if (kind === "email.delivered") {
    await sql("update email_sends set status = 'delivered', delivered_at = coalesce(delivered_at, now()) where id = $1", [send.id]);
  } else if (kind === "email.opened") {
    await sql("update email_sends set opened_at = coalesce(opened_at, now()) where id = $1", [send.id]);
  } else if (kind === "email.clicked") {
    await sql("update email_sends set clicked_at = coalesce(clicked_at, now()) where id = $1", [send.id]);
  } else if (kind === "email.bounced") {
    await sql("update email_sends set status = 'bounced' where id = $1", [send.id]);
    await suppress(send.business_id, send.email, "bounce");
  } else if (kind === "email.complained") {
    await suppress(send.business_id, send.email, "complaint");
  }
  await sql(
    "insert into email_events (id, business_id, campaign_id, send_id, kind, detail) values ($1, $2, $3, $4, $5, $6)",
    [id("evt"), send.business_id, send.campaign_id, send.id, kind || "provider", providerId],
  );
  return Response.json({ ok: true });
}
