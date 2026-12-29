import type { BusinessContext } from "./auth";
import { sql, sqlOne } from "./db";
import { sendProviderEmail, sharedFromAddress } from "./email-provider";
import { id } from "./ids";
import { appPublicUrl } from "./public-url";
import { allowHit } from "./rate-limit";
import { planAllowsPaidFeatures } from "./plan-access";
import { requireVerified } from "./verify";

const CONFIRM_HOURLY_CAP = 20;
const CONFIRM_DAILY_CAP = 100;

export async function requireContactAccess(ctx: BusinessContext): Promise<Response | null> {
  const unverified = await requireVerified(ctx);
  if (unverified) return unverified;
  if (!planAllowsPaidFeatures(ctx)) {
    return Response.json({ error: "Choose a plan before adding email contacts." }, { status: 402 });
  }
  return null;
}

async function allowConfirmMail(businessId: string, email: string): Promise<boolean> {
  if (!(await allowHit(`confirm-address:${businessId}:${email}`, 1, "24 hours"))) return false;
  if (!(await allowHit(`confirm-hour:${businessId}`, CONFIRM_HOURLY_CAP, "1 hour"))) return false;
  if (!(await allowHit(`confirm-day:${businessId}`, CONFIRM_DAILY_CAP, "1 day"))) return false;
  return true;
}

export async function sendConfirmMail(ctx: BusinessContext, email: string, confirmToken: string): Promise<void> {
  if (!process.env.RESEND_API_KEY?.trim() || ctx.demo || !(await allowConfirmMail(ctx.business.id, email))) return;
  const base = appPublicUrl() || "http://127.0.0.1:3000";
  await sendProviderEmail({
    from: sharedFromAddress(),
    to: email,
    subject: `Confirm your subscription to ${ctx.business.name}`,
    html: `<p>Confirm that you want email from ${ctx.business.name}.</p><p><a href="${base}/confirm-contact?token=${encodeURIComponent(confirmToken)}">Confirm subscription</a></p>`,
    headers: {},
    tags: [{ name: "kind", value: "confirm" }],
  });
}

export async function fileContact(businessId: string, contactId: string, listId?: string | null, tagName?: string): Promise<void> {
  if (listId && (await sqlOne("select id from email_lists where id = $1 and business_id = $2", [listId, businessId]))) {
    await sql("insert into email_list_members (list_id, contact_id, business_id) values ($1, $2, $3) on conflict do nothing", [listId, contactId, businessId]);
  }
  if (!tagName) return;
  await sql("insert into email_tags (id, business_id, name) values ($1, $2, $3) on conflict (business_id, name) do nothing", [id("tag"), businessId, tagName]);
  const tag = await sqlOne<{ id: string }>("select id from email_tags where business_id = $1 and name = $2", [businessId, tagName]);
  if (tag) {
    await sql("insert into email_contact_tags (contact_id, tag_id, business_id) values ($1, $2, $3) on conflict do nothing", [contactId, tag.id, businessId]);
  }
}
