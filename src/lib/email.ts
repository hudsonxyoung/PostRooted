import { emailTokenValid, signEmailToken } from "./crypto-store";
import { sql, sqlOne } from "./db";
import { escapeHtml, safeBrandColor, sanitizeEmailHtml } from "./email-html";
import { sendProviderEmail, sharedFromAddress } from "./email-provider";
import { id } from "./ids";
import { planLimits } from "./platforms";
import { appPublicUrl } from "./public-url";

export const EMAIL_TEMPLATES: Record<string, { name: string; html: string }> = {
  newsletter: {
    name: "Newsletter",
    html: "<h1>This week at {{business_name}}</h1><p>Hi {{first_name}}, here is what is new.</p><p><a href=\"https://example.com\">See the details</a></p>",
  },
  offer: {
    name: "Offer",
    html: "<h1>A note for {{first_name}}</h1><p>{{business_name}} has something ready for you.</p><p><a href=\"https://example.com\">Claim the offer</a></p>",
  },
  event: {
    name: "Event",
    html: "<h1>You are invited</h1><p>Hi {{first_name}}, save a seat with {{business_name}}.</p><p><a href=\"https://example.com\">Reserve a spot</a></p>",
  },
};

export { sanitizeEmailHtml } from "./email-html";

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

function monthKey(date = new Date()): string {
  return date.toISOString().slice(0, 7);
}

export function emailCap(plan: string | null): number {
  return planLimits(plan).emails;
}

export async function emailUsage(businessId: string): Promise<number> {
  const row = await sqlOne<{ sent: number }>("select sent from email_usage where business_id = $1 and month = $2", [
    businessId,
    monthKey(),
  ]);
  return row?.sent ?? 0;
}

export async function addEmailUsage(businessId: string, count: number): Promise<void> {
  await sql(
    `insert into email_usage (business_id, month, sent) values ($1, $2, $3)
     on conflict (business_id, month) do update set sent = email_usage.sent + excluded.sent`,
    [businessId, monthKey(), count],
  );
}

export async function publicBase(): Promise<string> {
  return appPublicUrl() || "http://127.0.0.1:3000";
}

export async function emailToken(sendId: string): Promise<string> {
  const signature = await signEmailToken(sendId);
  return `${sendId}.${signature}`;
}

export async function readEmailToken(token: string): Promise<string | null> {
  const split = token.lastIndexOf(".");
  if (split < 1) return null;
  const sendId = token.slice(0, split);
  const signature = token.slice(split + 1);
  if (!(await emailTokenValid(sendId, signature))) return null;
  return sendId;
}

export function applyMerge(html: string, fields: Record<string, string>): string {
  return html.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, key: string) => escapeHtml(fields[key.toLowerCase()] ?? ""));
}

export async function renderCampaignHtml(input: {
  html: string;
  preheader?: string | null;
  businessName: string;
  brandColor: string;
  address: string;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  unsubscribeUrl: string;
  openUrl?: string;
  clickBase?: string;
  sendToken?: string;
}): Promise<string> {
  let body = applyMerge(sanitizeEmailHtml(input.html), {
    first_name: input.firstName || "there",
    last_name: input.lastName || "",
    email: input.email,
    business_name: input.businessName,
  });
  if (input.clickBase && input.sendToken) {
    body = body.replace(/href="(https?:\/\/[^"]+)"/gi, (_, url: string) => {
      const tracked = `${input.clickBase}?u=${encodeURIComponent(url)}`;
      return `href="${tracked}"`;
    });
  }
  const pixel = input.openUrl ? `<img src="${input.openUrl}" width="1" height="1" alt="" />` : "";
  const preheader = input.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden">${escapeHtml(input.preheader)}</div>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f6f1e8;color:#1c1917;font-family:Georgia,serif">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#fffaf4;border:1px solid #e7dfd2">
<tr><td style="padding:20px 24px;background:${safeBrandColor(input.brandColor)};color:#fffaf4;font-size:20px">${escapeHtml(input.businessName)}</td></tr>
<tr><td style="padding:24px;font-size:16px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:16px 24px;font-size:12px;line-height:1.5;color:#6b6258">
${escapeHtml(input.businessName)}<br/>${escapeHtml(input.address)}<br/>
<a href="${escapeHtml(input.unsubscribeUrl)}">Unsubscribe</a>
</td></tr></table></td></tr></table>${pixel}</body></html>`;
}

export async function senderFor(businessId: string, fromName: string): Promise<string> {
  const domain = await sqlOne<{ domain: string; status: string }>(
    "select domain, status from email_domains where business_id = $1",
    [businessId],
  );
  const name = fromName.replace(/[<>]/g, "").slice(0, 80) || "PostRooted";
  if (domain?.status === "verified") return `${name} <campaigns@${domain.domain}>`;
  const shared = sharedFromAddress();
  const address = shared.includes("<") ? shared.slice(shared.indexOf("<")) : `<${shared}>`;
  return `${name} ${address}`;
}

export async function suppress(businessId: string, email: string, reason: string): Promise<void> {
  const normalized = normalizeEmail(email);
  await sql(
    `insert into email_suppressions (id, business_id, email, reason) values ($1, $2, $3, $4)
     on conflict (business_id, email) do update set reason = excluded.reason`,
    [id("sup"), businessId, normalized, reason],
  );
  const status = reason === "bounce" ? "bounced" : reason === "complaint" ? "complained" : "unsubscribed";
  await sql("update email_contacts set status = $3 where business_id = $1 and email = $2", [businessId, normalized, status]);
}

export async function startCampaign(campaignId: string, businessId: string): Promise<void> {
  const campaign = await sqlOne<{
    id: string;
    list_id: string | null;
    tag_id: string | null;
    status: string;
  }>("select id, list_id, tag_id, status from email_campaigns where id = $1 and business_id = $2", [campaignId, businessId]);
  if (!campaign || (campaign.status !== "scheduled" && campaign.status !== "sending" && campaign.status !== "draft")) return;

  const business = await sqlOne<{ plan: string | null; physical_address: string | null }>(
    "select plan, physical_address from businesses where id = $1",
    [businessId],
  );
  if (!business?.physical_address?.trim()) {
    await sql("update email_campaigns set status = 'draft' where id = $1", [campaignId]);
    return;
  }

  const recipients = await sql<{ id: string; email: string }>(
    `select c.id, c.email
     from email_contacts c
     where c.business_id = $1
       and c.status = 'subscribed'
       and c.consented_at is not null
       and not exists (select 1 from email_suppressions s where s.business_id = c.business_id and s.email = c.email)
       and ($2::text is null or exists (select 1 from email_list_members m where m.contact_id = c.id and m.list_id = $2))
       and ($3::text is null or exists (select 1 from email_contact_tags t where t.contact_id = c.id and t.tag_id = $3))`,
    [businessId, campaign.list_id, campaign.tag_id],
  );

  const used = await emailUsage(businessId);
  const cap = emailCap(business.plan);
  const daily = await sqlOne<{ n: number }>(
    "select count(*)::int as n from email_sends where business_id = $1 and sent_at >= date_trunc('day', now())",
    [businessId],
  );
  const sendCap = business.plan === "pro" ? 5000 : business.plan === "growth" ? 2000 : 500;
  const dayCap = business.plan === "pro" ? 10000 : business.plan === "growth" ? 3000 : 500;
  if (recipients.length > sendCap || used + recipients.length > cap || (daily?.n ?? 0) + recipients.length > dayCap) {
    await sql("update email_campaigns set status = 'draft' where id = $1", [campaignId]);
    return;
  }

  for (const recipient of recipients) {
    await sql(
      `insert into email_sends (id, campaign_id, business_id, contact_id, email, status)
       values ($1, $2, $3, $4, $5, 'queued')
       on conflict (campaign_id, contact_id) do nothing`,
      [id("snd"), campaignId, businessId, recipient.id, recipient.email],
    );
  }
  await sql("update email_campaigns set status = 'sending', scheduled_at = coalesce(scheduled_at, now()) where id = $1", [
    campaignId,
  ]);
}

export async function processEmailQueue(): Promise<void> {
  const due = await sql<{ id: string; business_id: string }>(
    `select c.id, c.business_id from email_campaigns c
     join businesses b on b.id = c.business_id
     where c.status = 'scheduled' and c.scheduled_at <= now()
       and (
         b.is_demo = true
         or b.plan_status in ('active', 'trialing')
         or (b.plan_status = 'past_due' and b.plan_past_due_at > now() - interval '3 days')
       )
     order by c.scheduled_at asc
     limit 5`,
  );
  for (const campaign of due) {
    await startCampaign(campaign.id, campaign.business_id);
  }

  const batch = await sql<{
    id: string;
    campaign_id: string;
    business_id: string;
    contact_id: string;
    email: string;
    attempts: number;
  }>(
    `select s.id, s.campaign_id, s.business_id, s.contact_id, s.email, s.attempts
     from email_sends s
     join businesses b on b.id = s.business_id
     where (s.status = 'queued' or (s.status = 'failed' and s.attempts < 3))
       and (
         b.is_demo = true
         or b.plan_status in ('active', 'trialing')
         or (b.plan_status = 'past_due' and b.plan_past_due_at > now() - interval '3 days')
       )
     order by s.id
     limit 40`,
  );

  for (const send of batch) {
    const suppressed = await sqlOne("select id from email_suppressions where business_id = $1 and email = $2", [
      send.business_id,
      send.email,
    ]);
    const contact = await sqlOne<{
      first_name: string | null;
      last_name: string | null;
      status: string;
      consented_at: string | null;
    }>("select first_name, last_name, status, consented_at from email_contacts where id = $1 and business_id = $2", [
      send.contact_id,
      send.business_id,
    ]);
    if (suppressed || !contact || contact.status !== "subscribed" || !contact.consented_at) {
      await sql("update email_sends set status = 'suppressed' where id = $1", [send.id]);
      continue;
    }

    const campaign = await sqlOne<{
      subject: string;
      preheader: string | null;
      from_name: string;
      reply_to: string | null;
      html: string;
    }>("select subject, preheader, from_name, reply_to, html from email_campaigns where id = $1", [send.campaign_id]);
    const business = await sqlOne<{ name: string; brand_color: string; physical_address: string | null; is_demo: boolean }>(
      "select name, brand_color, physical_address, is_demo from businesses where id = $1",
      [send.business_id],
    );
    if (!campaign || !business?.physical_address) {
      await sql("update email_sends set status = 'failed', error = $2, attempts = attempts + 1 where id = $1", [
        send.id,
        "Campaign is missing a physical address.",
      ]);
      continue;
    }

    const token = await emailToken(send.id);
    const base = await publicBase();
    const html = await renderCampaignHtml({
      html: campaign.html,
      preheader: campaign.preheader,
      businessName: business.name,
      brandColor: safeBrandColor(business.brand_color || "#1f6b4a"),
      address: business.physical_address,
      firstName: contact.first_name,
      lastName: contact.last_name,
      email: send.email,
      unsubscribeUrl: `${base}/u/${token}`,
      openUrl: `${base}/e/o/${token}`,
      clickBase: `${base}/e/c/${token}`,
      sendToken: token,
    });

    try {
      const from = await senderFor(send.business_id, campaign.from_name);
      const result = await sendProviderEmail({
        from,
        to: send.email,
        subject: applyMerge(campaign.subject, {
          first_name: contact.first_name || "there",
          last_name: contact.last_name || "",
          email: send.email,
          business_name: business.name,
        }),
        html,
        replyTo: campaign.reply_to || undefined,
        headers: {
          "List-Unsubscribe": `<${base}/api/email/unsubscribe?token=${encodeURIComponent(token)}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        tags: [
          { name: "campaign_id", value: send.campaign_id },
          { name: "send_id", value: send.id },
        ],
      }, Boolean(business.is_demo));
      await sql(
        "update email_sends set status = 'sent', provider_id = $2, sent_at = now(), attempts = attempts + 1, error = null where id = $1",
        [send.id, result.id],
      );
      await addEmailUsage(send.business_id, 1);
      await sql(
        "insert into email_events (id, business_id, campaign_id, send_id, kind) values ($1, $2, $3, $4, 'sent')",
        [id("evt"), send.business_id, send.campaign_id, send.id],
      );
      if (business.is_demo || !process.env.RESEND_API_KEY?.trim()) {
        await sql("update email_sends set status = 'delivered', delivered_at = now() where id = $1", [send.id]);
        await sql(
          "insert into email_events (id, business_id, campaign_id, send_id, kind) values ($1, $2, $3, $4, 'delivered')",
          [id("evt"), send.business_id, send.campaign_id, send.id],
        );
      }
    } catch (error) {
      await sql("update email_sends set status = 'failed', attempts = attempts + 1, error = $2 where id = $1", [
        send.id,
        error instanceof Error ? error.message : "Send failed",
      ]);
    }
  }

  await sql(
    `update email_campaigns set status = 'sent', sent_at = now()
     where status = 'sending'
       and not exists (
         select 1 from email_sends s
         where s.campaign_id = email_campaigns.id and s.status in ('queued', 'failed') and s.attempts < 3
       )
       and exists (select 1 from email_sends s where s.campaign_id = email_campaigns.id)`,
  );
}

export async function campaignStats(campaignId: string, businessId: string) {
  return sqlOne<{
    recipients: number;
    delivered: number;
    opens: number;
    clicks: number;
    bounces: number;
    unsubscribes: number;
  }>(
    `select
        count(*)::int as recipients,
        count(*) filter (where delivered_at is not null or status = 'delivered')::int as delivered,
        count(*) filter (where opened_at is not null)::int as opens,
        count(*) filter (where clicked_at is not null)::int as clicks,
        count(*) filter (where status = 'bounced')::int as bounces,
        count(*) filter (where unsubscribed_at is not null)::int as unsubscribes
     from email_sends
     where campaign_id = $1 and business_id = $2`,
    [campaignId, businessId],
  );
}

export async function businessEmailStats(businessId: string, sinceDays?: number) {
  return sqlOne<{
    delivered: number;
    opens: number;
    clicks: number;
    bounces: number;
    unsubscribes: number;
  }>(
    `select
        count(*) filter (where delivered_at is not null or status = 'delivered')::int as delivered,
        count(*) filter (where opened_at is not null)::int as opens,
        count(*) filter (where clicked_at is not null)::int as clicks,
        count(*) filter (where status = 'bounced')::int as bounces,
        count(*) filter (where unsubscribed_at is not null)::int as unsubscribes
     from email_sends
     where business_id = $1
       and ($2::int is null or sent_at >= now() - ($2::int || ' days')::interval)`,
    [businessId, sinceDays ?? null],
  );
}
