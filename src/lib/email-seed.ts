import { sql, sqlOne } from "./db";

const DEMO = "biz_harbor";

function daysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

export async function ensureEmailDemo(): Promise<void> {
  const existing = await sqlOne("select id from email_campaigns where id = 'cmp_holiday'");
  if (existing) return;

  await sql(
    `update businesses
     set physical_address = coalesce(physical_address, '18 Main Street, Portland, ME 04101'),
         email_from_name = coalesce(email_from_name, 'Sample Coffee Shop'),
         brand_color = '#1f6b4a'
     where id = $1`,
    [DEMO],
  );

  await sql(
    `insert into email_lists (id, business_id, name) values
     ('lst_regulars', $1, 'Regulars'),
     ('lst_wholesale', $1, 'Wholesale')
     on conflict (id) do nothing`,
    [DEMO],
  );
  await sql(
    `insert into email_tags (id, business_id, name) values
     ('tag_vip', $1, 'VIP'),
     ('tag_class', $1, 'Cupping class')
     on conflict (id) do nothing`,
    [DEMO],
  );

  const people = [
    ["ada", "Ada", "Cole", "VIP"],
    ["ben", "Ben", "Ortiz", ""],
    ["cara", "Cara", "Nguyen", "Cupping class"],
    ["dev", "Dev", "Shah", "VIP"],
    ["elle", "Elle", "Brooks", ""],
    ["finn", "Finn", "Walsh", "Cupping class"],
    ["gia", "Gia", "Romero", ""],
    ["hugo", "Hugo", "Bennett", "VIP"],
  ];
  for (const [slug, first, last, tag] of people) {
    const contactId = `ctc_${slug}`;
    await sql(
      `insert into email_contacts (id, business_id, email, first_name, last_name, status, consent_source, consented_at)
       values ($1, $2, $3, $4, $5, 'subscribed', 'demo', now())
       on conflict (id) do nothing`,
      [contactId, DEMO, `${slug}@samplecoffee.example`, first, last],
    );
    await sql(
      `insert into email_list_members (list_id, contact_id, business_id)
       values ('lst_regulars', $1, $2) on conflict do nothing`,
      [contactId, DEMO],
    );
    if (tag === "VIP") {
      await sql(
        `insert into email_contact_tags (contact_id, tag_id, business_id)
         values ($1, 'tag_vip', $2) on conflict do nothing`,
        [contactId, DEMO],
      );
    }
    if (tag === "Cupping class") {
      await sql(
        `insert into email_contact_tags (contact_id, tag_id, business_id)
         values ($1, 'tag_class', $2) on conflict do nothing`,
        [contactId, DEMO],
      );
    }
  }

  await sql(
    `insert into email_contacts (id, business_id, email, first_name, last_name, status, consent_source, consented_at)
     values ('ctc_unsub', $1, 'left@samplecoffee.example', 'Riley', 'Chen', 'unsubscribed', 'demo', now())
     on conflict (id) do nothing`,
    [DEMO],
  );
  await sql(
    `insert into email_suppressions (id, business_id, email, reason)
     values ('sup_unsub', $1, 'left@samplecoffee.example', 'unsubscribe')
     on conflict (business_id, email) do nothing`,
    [DEMO],
  );

  await sql(
    `insert into email_campaigns
      (id, business_id, name, subject, preheader, from_name, reply_to, list_id, html, status, scheduled_at, sent_at)
     values
      ('cmp_holiday', $1, 'Holiday hours', 'Holiday hours at Sample Coffee Shop', 'Open 7am to 4pm this week', 'Sample Coffee Shop', 'hello@samplecoffee.example', 'lst_regulars',
       '<h1>Holiday hours</h1><p>Hi {{first_name}}, we are open 7am to 4pm this week.</p>', 'sent', $2, $2),
      ('cmp_class', $1, 'Cupping class', 'Saturday cupping class', 'Eight seats left', 'Sample Coffee Shop', 'hello@samplecoffee.example', 'lst_regulars',
       '<h1>Saturday cupping</h1><p>Hi {{first_name}}, six coffees and no jargon.</p>', 'sent', $3, $3)
     on conflict (id) do nothing`,
    [DEMO, daysAgo(4), daysAgo(9)],
  );

  const contacts = await sql<{ id: string; email: string }>(
    "select id, email from email_contacts where business_id = $1 and status = 'subscribed'",
    [DEMO],
  );
  for (const campaign of ["cmp_holiday", "cmp_class"]) {
    let index = 0;
    for (const contact of contacts) {
      index += 1;
      const sendId = `snd_${campaign}_${contact.id}`;
      const opened = index % 3 !== 0;
      const clicked = index % 4 === 0;
      const bounced = index === contacts.length;
      await sql(
        `insert into email_sends
          (id, campaign_id, business_id, contact_id, email, status, provider_id, attempts, sent_at, delivered_at, opened_at, clicked_at)
         values ($1, $2, $3, $4, $5, $6, $7, 1, $8, $9, $10, $11)
         on conflict (id) do nothing`,
        [
          sendId,
          campaign,
          DEMO,
          contact.id,
          contact.email,
          bounced ? "bounced" : "delivered",
          `mock_${sendId}`,
          daysAgo(campaign === "cmp_holiday" ? 4 : 9),
          bounced ? null : daysAgo(campaign === "cmp_holiday" ? 4 : 9),
          opened && !bounced ? daysAgo(campaign === "cmp_holiday" ? 3 : 8) : null,
          clicked && !bounced ? daysAgo(campaign === "cmp_holiday" ? 3 : 8) : null,
        ],
      );
    }
  }

  await sql(
    `insert into email_usage (business_id, month, sent)
     values ($1, $2, 16)
     on conflict (business_id, month) do nothing`,
    [DEMO, new Date().toISOString().slice(0, 7)],
  );

  await sql(
    `insert into email_domains (business_id, domain, status, provider_id, records_json)
     values ($1, 'samplecoffee.example', 'pending', 'mock_domain_harbor', $2)
     on conflict (business_id) do nothing`,
    [
      DEMO,
      JSON.stringify([
        { record: "DKIM", name: "resend._domainkey", type: "TXT", value: "p=mock-dkim-key", status: "not_started" },
        { record: "SPF", name: "send", type: "TXT", value: "v=spf1 include:amazonses.com ~all", status: "not_started" },
      ]),
    ],
  );
}
