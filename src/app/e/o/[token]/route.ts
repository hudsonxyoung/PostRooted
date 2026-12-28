import { sql, sqlOne } from "@/lib/db";
import { readEmailToken } from "@/lib/email";
import { id } from "@/lib/ids";

const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const sendId = await readEmailToken(token);
  if (sendId && !sendId.startsWith("test_")) {
    const send = await sqlOne<{ id: string; business_id: string; campaign_id: string; opened_at: string | null }>(
      "select id, business_id, campaign_id, opened_at from email_sends where id = $1",
      [sendId],
    );
    if (send && !send.opened_at) {
      await sql("update email_sends set opened_at = now() where id = $1", [send.id]);
      await sql(
        "insert into email_events (id, business_id, campaign_id, send_id, kind) values ($1, $2, $3, $4, 'open')",
        [id("evt"), send.business_id, send.campaign_id, send.id],
      );
    }
  }
  return new Response(PIXEL, { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
}
