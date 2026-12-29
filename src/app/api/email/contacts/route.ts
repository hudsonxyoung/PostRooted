import { assertWritable, demoAddressAllowed, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { normalizeEmail, validEmail } from "@/lib/email";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { detailedRouteError, routeError } from "@/lib/route-error";

export async function DELETE(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body?.id) return Response.json({ error: "Choose a contact to remove." }, { status: 400 });
    const contact = await sqlOne<{ id: string }>("select id from email_contacts where id = $1 and business_id = $2", [body.id, ctx.business.id]);
    if (!contact) return Response.json({ error: "Contact not found." }, { status: 404 });
    await sql("delete from email_list_members where business_id = $1 and contact_id = $2", [ctx.business.id, contact.id]);
    await sql("delete from email_contact_tags where business_id = $1 and contact_id = $2", [ctx.business.id, contact.id]);
    await sql("delete from email_sends where business_id = $1 and contact_id = $2", [ctx.business.id, contact.id]);
    await sql("delete from email_contacts where id = $1 and business_id = $2", [contact.id, ctx.business.id]);
    return Response.json({ ok: true });
  } catch (error) {
    return routeError(error, "Could not remove the contact.");
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { fileContact, requireContactAccess, sendConfirmMail } = await import("@/lib/confirm-mail");
    const blocked = await requireContactAccess(ctx);
    if (blocked) return blocked;
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      firstName?: string;
      lastName?: string;
      listId?: string;
      tag?: string;
      consent?: boolean;
    } | null;
    const email = normalizeEmail(body?.email ?? "");
    if (!validEmail(email)) return Response.json({ error: "Enter a valid email." }, { status: 400 });
    if (ctx.demo && !demoAddressAllowed(email)) {
      return Response.json({ error: "Demo contacts must use an example address, such as name@example.com." }, { status: 400 });
    }
    if (!body?.consent) return Response.json({ error: "Confirm this contact opted in." }, { status: 400 });
    const limits = limitsFor(ctx);
    const existingContact = await sqlOne<{ id: string }>("select id from email_contacts where business_id = $1 and email = $2", [ctx.business.id, email]);
    const contactCount = await sqlOne<{ n: number }>("select count(*)::int as n from email_contacts where business_id = $1", [ctx.business.id]);
    if (!existingContact && (contactCount?.n ?? 0) >= limits.contacts) {
      return Response.json({ error: `The ${limits.label} plan includes ${limits.contacts.toLocaleString()} contacts. Upgrade on Billing for more.` }, { status: 402 });
    }
    const suppressed = await sqlOne("select id from email_suppressions where business_id = $1 and email = $2", [
      ctx.business.id,
      email,
    ]);
    if (suppressed) return Response.json({ error: "That address is on the suppression list." }, { status: 409 });

    const contactId = id("ctc");
    const { randomBytes } = await import("node:crypto");
    const { contactConfirmHash } = await import("@/lib/verify");
    const confirmToken = randomBytes(18).toString("base64url");
    await sql(
      `insert into email_contacts (id, business_id, email, first_name, last_name, status, consent_source, consented_at, confirm_token_hash)
       values ($1, $2, $3, $4, $5, 'pending', 'manual', null, $6)
       on conflict (business_id, email) do update
         set first_name = excluded.first_name,
             last_name = excluded.last_name,
             status = case when email_contacts.status = 'subscribed' then 'subscribed' else 'pending' end,
             consent_source = 'manual',
             confirm_token_hash = case when email_contacts.status = 'subscribed' then email_contacts.confirm_token_hash else excluded.confirm_token_hash end`,
      [contactId, ctx.business.id, email, body.firstName?.trim() || null, body.lastName?.trim() || null, contactConfirmHash(confirmToken)],
    );
    await sendConfirmMail(ctx, email, confirmToken);
    const saved = await sqlOne<{ id: string }>("select id from email_contacts where business_id = $1 and email = $2", [
      ctx.business.id,
      email,
    ]);
    if (saved) await fileContact(ctx.business.id, saved.id, body.listId, body.tag?.trim().slice(0, 40));
    return Response.json({ ok: true });
  } catch (error) {
    return detailedRouteError(error, "Could not save the contact.");
  }
}
