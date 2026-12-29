import { assertWritable, demoAddressAllowed, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { normalizeEmail, validEmail } from "@/lib/email";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { detailedRouteError } from "@/lib/route-error";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((item) => item.some((value) => value.trim()));
}

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { fileContact, requireContactAccess, sendConfirmMail } = await import("@/lib/confirm-mail");
    const blocked = await requireContactAccess(ctx);
    if (blocked) return blocked;
    const form = await request.formData();
    if (String(form.get("consent") ?? "") !== "yes") {
      return Response.json({ error: "Confirm these contacts opted in before importing." }, { status: 400 });
    }
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a CSV file." }, { status: 400 });
    if (file.size > 2_000_000) return Response.json({ error: "CSV must be 2 MB or smaller." }, { status: 400 });
    const rows = parseCsv(await file.text());
    if (rows.length < 2) return Response.json({ error: "The CSV needs a header row and at least one contact." }, { status: 400 });
    if (rows.length > 20001) return Response.json({ error: "Import 20,000 contacts or fewer at a time." }, { status: 400 });

    const emailCol = Number(form.get("emailCol"));
    const firstCol = Number(form.get("firstCol"));
    const lastCol = Number(form.get("lastCol"));
    const tagCol = Number(form.get("tagCol"));
    const listId = String(form.get("listId") ?? "");
    if (!Number.isInteger(emailCol) || emailCol < 0) return Response.json({ error: "Map the email column." }, { status: 400 });

    let imported = 0;
    let skipped = 0;
    const seen = new Set<string>();
    const limits = limitsFor(ctx);
    let contactCount = (await sqlOne<{ n: number }>("select count(*)::int as n from email_contacts where business_id = $1", [ctx.business.id]))?.n ?? 0;
    for (const row of rows.slice(1)) {
      const email = normalizeEmail(row[emailCol] ?? "");
      if (!validEmail(email) || seen.has(email) || (ctx.demo && !demoAddressAllowed(email))) {
        skipped += 1;
        continue;
      }
      seen.add(email);
      const suppressed = await sqlOne("select id from email_suppressions where business_id = $1 and email = $2", [
        ctx.business.id,
        email,
      ]);
      if (suppressed) {
        skipped += 1;
        continue;
      }
      const existing = await sqlOne("select id from email_contacts where business_id = $1 and email = $2", [ctx.business.id, email]);
      if (!existing && contactCount >= limits.contacts) {
        skipped += 1;
        continue;
      }
      if (!existing) contactCount += 1;
      const { randomBytes } = await import("node:crypto");
      const { contactConfirmHash } = await import("@/lib/verify");
      const confirmToken = randomBytes(18).toString("base64url");
      await sql(
        `insert into email_contacts (id, business_id, email, first_name, last_name, status, consent_source, consented_at, confirm_token_hash)
         values ($1, $2, $3, $4, $5, 'pending', 'import', null, $6)
         on conflict (business_id, email) do update
           set first_name = coalesce(excluded.first_name, email_contacts.first_name),
               last_name = coalesce(excluded.last_name, email_contacts.last_name),
               status = case when email_contacts.status = 'subscribed' then 'subscribed' else 'pending' end,
               confirm_token_hash = case when email_contacts.status = 'subscribed' then email_contacts.confirm_token_hash else excluded.confirm_token_hash end`,
        [
          id("ctc"),
          ctx.business.id,
          email,
          firstCol >= 0 ? row[firstCol]?.trim() || null : null,
          lastCol >= 0 ? row[lastCol]?.trim() || null : null,
          contactConfirmHash(confirmToken),
        ],
      );
      if (!existing) await sendConfirmMail(ctx, email, confirmToken).catch(() => undefined);
      const saved = await sqlOne<{ id: string; status: string }>(
        "select id, status from email_contacts where business_id = $1 and email = $2",
        [ctx.business.id, email],
      );
      if (!saved || saved.status !== "subscribed") {
        skipped += 1;
        continue;
      }
      await fileContact(ctx.business.id, saved.id, listId, tagCol >= 0 ? row[tagCol]?.trim().slice(0, 40) : "");
      imported += 1;
    }
    return Response.json({ imported, skipped });
  } catch (error) {
    return detailedRouteError(error, "Could not import contacts.");
  }
}
