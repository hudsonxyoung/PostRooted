import { assertWritable, AuthError, demoAddressAllowed, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { normalizeEmail, validEmail } from "@/lib/email";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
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
    await sql(
      `insert into email_contacts (id, business_id, email, first_name, last_name, status, consent_source, consented_at)
       values ($1, $2, $3, $4, $5, 'subscribed', 'manual', now())
       on conflict (business_id, email) do update
         set first_name = excluded.first_name,
             last_name = excluded.last_name,
             status = 'subscribed',
             consent_source = 'manual',
             consented_at = now()`,
      [contactId, ctx.business.id, email, body.firstName?.trim() || null, body.lastName?.trim() || null],
    );
    const saved = await sqlOne<{ id: string }>("select id from email_contacts where business_id = $1 and email = $2", [
      ctx.business.id,
      email,
    ]);
    if (body.listId && saved) {
      const list = await sqlOne("select id from email_lists where id = $1 and business_id = $2", [body.listId, ctx.business.id]);
      if (list) {
        await sql(
          `insert into email_list_members (list_id, contact_id, business_id) values ($1, $2, $3) on conflict do nothing`,
          [body.listId, saved.id, ctx.business.id],
        );
      }
    }
    if (body.tag?.trim() && saved) {
      const tagName = body.tag.trim().slice(0, 40);
      await sql(
        `insert into email_tags (id, business_id, name) values ($1, $2, $3) on conflict (business_id, name) do nothing`,
        [id("tag"), ctx.business.id, tagName],
      );
      const tag = await sqlOne<{ id: string }>("select id from email_tags where business_id = $1 and name = $2", [
        ctx.business.id,
        tagName,
      ]);
      if (tag) {
        await sql(
          `insert into email_contact_tags (contact_id, tag_id, business_id) values ($1, $2, $3) on conflict do nothing`,
          [saved.id, tag.id, ctx.business.id],
        );
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not save the contact." }, { status });
  }
}
