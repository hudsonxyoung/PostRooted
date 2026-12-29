import { ready, sql, sqlOne } from "@/lib/db";
import { contactConfirmHash } from "@/lib/verify";

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim() ?? "";
  if (!token) return Response.json({ error: "Missing confirmation token." }, { status: 400 });
  const contact = await sqlOne<{ id: string }>(
    "select id from email_contacts where confirm_token_hash = $1 and status = 'pending'",
    [contactConfirmHash(token)],
  );
  if (!contact) return Response.json({ error: "That confirmation link is invalid or already used." }, { status: 400 });
  await sql(
    "update email_contacts set status = 'subscribed', consented_at = now(), confirm_token_hash = null where id = $1",
    [contact.id],
  );
  return Response.json({ ok: true });
}
