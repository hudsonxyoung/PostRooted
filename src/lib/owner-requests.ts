import { maskSecrets } from "./ashlyn-guard";
import { sql, sqlOne } from "./db";
import { emailMode, sendProviderEmail, sharedFromAddress } from "./email-provider";
import { id, token } from "./ids";

type OwnerRequest = { id: string; question: string; reply_email: string | null; reply_verified: boolean; created_at: string };

export async function askOwner(question: string, source: "question" | "answer", contact: { email: string; verified: boolean } | null): Promise<string> {
  const replyKey = token();
  await sql(
    "insert into owner_requests (id, reply_key, question, source, reply_email, reply_verified) values ($1, $2, $3, $4, $5, $6)",
    [id("own"), replyKey, maskSecrets(question), source, contact?.email ?? null, contact?.verified ?? false],
  );
  return replyKey;
}

export async function addReplyEmail(replyKey: string, email: string): Promise<boolean> {
  const row = await sqlOne(
    `update owner_requests set reply_email = $2, notified_at = null
     where reply_key = $1 and reply_email is null and created_at > now() - interval '1 day' returning id`,
    [replyKey, email],
  );
  return Boolean(row);
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Emails waiting requests to the owner. They stay queued until OWNER_EMAIL and email sending are set up. */
export async function deliverOwnerRequests(): Promise<number> {
  const owner = process.env.OWNER_EMAIL?.trim() ?? "";
  if (!owner || emailMode() === "mock") return 0;
  // Give a visitor a few minutes to leave an email, so the owner gets one message.
  const rows = await sql<OwnerRequest>(
    `update owner_requests set notified_at = now()
     where id in (
       select id from owner_requests
       where notified_at is null and (reply_email is not null or created_at < now() - interval '5 minutes')
       order by created_at limit 20
     )
     returning id, question, reply_email, reply_verified, created_at`,
  );
  let sent = 0;
  for (const row of rows) {
    const from = !row.reply_email
      ? "They did not leave an email."
      : row.reply_verified
        ? `From the signed-in account ${row.reply_email}, which has a verified email.`
        : `They gave this email: ${row.reply_email}. It is not verified, so confirm who they are before sharing details or moving money.`;
    try {
      await sendProviderEmail({
        from: sharedFromAddress(),
        to: owner,
        subject: "Ashlyn passed you a question",
        html: `<p>Ashlyn did not answer this because it may involve money or private information.</p><blockquote>${escapeHtml(row.question)}</blockquote><p>${escapeHtml(from)}</p>`,
        replyTo: row.reply_email ?? undefined,
        headers: {},
        tags: [{ name: "kind", value: "owner-request" }],
      });
      sent += 1;
    } catch (error) {
      await sql("update owner_requests set notified_at = null where id = $1", [row.id]);
      console.error("owner request email failed", error instanceof Error ? error.message : "unknown");
    }
  }
  return sent;
}
