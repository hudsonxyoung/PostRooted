import { sql, sqlOne } from "./db";
import { emailMode, sendProviderEmail, sharedFromAddress } from "./email-provider";
import { id } from "./ids";
import { escapeHtml } from "./owner-requests";
import { appPublicUrl } from "./public-url";

export type WaitlistEntry = { id: string; email: string; business: string; created_at: string };

/** Joining twice keeps the first entry, so nobody can overwrite or look up someone else's. */
export async function joinWaitlist(email: string, business: string): Promise<void> {
  await sql("insert into waitlist (id, email, business) values ($1, $2, $3) on conflict (email) do nothing", [id("wait"), email, business]);
}

export async function waitlistEntries(): Promise<WaitlistEntry[]> {
  return sql<WaitlistEntry>("select id, email, business, created_at from waitlist order by created_at desc");
}

/** Tells the owner about new entries in one email, at most once an hour. */
export async function deliverWaitlistNews(): Promise<number> {
  const owner = process.env.OWNER_EMAIL?.trim() ?? "";
  if (!owner || emailMode() === "mock") return 0;
  const recent = await sqlOne("select id from waitlist where notified_at > now() - interval '1 hour' limit 1");
  if (recent) return 0;
  const rows = await sql<WaitlistEntry>(
    `update waitlist set notified_at = now()
     where id in (select id from waitlist where notified_at is null order by created_at limit 100)
     returning id, email, business, created_at`,
  );
  if (!rows.length) return 0;
  const total = await sqlOne<{ n: number }>("select count(*)::int as n from waitlist");
  const who = rows.length === 1 ? "1 new business" : `${rows.length} new businesses`;
  try {
    await sendProviderEmail({
      from: sharedFromAddress(),
      to: owner,
      subject: `${who} joined the PostRooted waitlist`,
      html: `<p>${who} joined. The waitlist now has ${total?.n ?? rows.length}.</p><ul>${rows
        .map((row) => `<li>${escapeHtml(row.business)}: ${escapeHtml(row.email)}</li>`)
        .join("")}</ul><p>Emails are not verified. See the full list at ${escapeHtml(`${appPublicUrl() ?? ""}/waitlist`)}</p>`,
      headers: {},
      tags: [{ name: "kind", value: "waitlist" }],
    });
    return rows.length;
  } catch (error) {
    await sql("update waitlist set notified_at = null where id = any($1)", [rows.map((row) => row.id)]);
    console.error("waitlist email failed", error instanceof Error ? error.message : "unknown");
    return 0;
  }
}
