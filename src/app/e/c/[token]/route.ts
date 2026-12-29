import { sql, sqlOne } from "@/lib/db";
import { readEmailToken } from "@/lib/email";
import { id } from "@/lib/ids";
import { safeHttpUrl } from "@/lib/urls";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const destination = safeHttpUrl(new URL(request.url).searchParams.get("u") ?? "");
  if (!destination || destination.startsWith("/")) return new Response("That link is not valid.", { status: 400 });
  const sendId = await readEmailToken(token);
  if (!sendId) return new Response("That link is not valid.", { status: 400 });
  if (!sendId.startsWith("test_")) {
    const campaign = await sqlOne<{ html: string }>(
      `select c.html from email_sends s join email_campaigns c on c.id = s.campaign_id where s.id = $1`,
      [sendId],
    );
    if (!campaign?.html.includes(destination) && !campaign?.html.includes(destination.replace(/&/g, "&amp;"))) {
      return new Response("That link is not valid.", { status: 400 });
    }
  }
  if (!sendId.startsWith("test_")) {
    const send = await sqlOne<{ id: string; business_id: string; campaign_id: string }>(
      "select id, business_id, campaign_id from email_sends where id = $1",
      [sendId],
    );
    if (send) {
      await sql("update email_sends set clicked_at = coalesce(clicked_at, now()), opened_at = coalesce(opened_at, now()) where id = $1", [
        send.id,
      ]);
      await sql(
        "insert into email_events (id, business_id, campaign_id, send_id, kind, detail) values ($1, $2, $3, $4, 'click', $5)",
        [id("evt"), send.business_id, send.campaign_id, send.id, destination],
      );
    }
  }
  return Response.redirect(destination, 302);
}
