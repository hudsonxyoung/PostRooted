import { sql, sqlOne } from "./db";

const DEMO = "biz_harbor";

export async function ensureConversionDemo(): Promise<void> {
  const existing = await sqlOne("select id from conversion_goals where id = 'gol_order'");
  if (!existing) {
    await sql(
      `insert into conversion_goals (id, business_id, name, kind, value_cents) values
       ('gol_order', $1, 'order', 'purchase', 1450),
       ('gol_class', $1, 'class_signup', 'booking', 4500),
       ('gol_menu', $1, 'menu_view', 'custom', 0),
       ('gol_lead', $1, 'wholesale_lead', 'lead', 0)
       on conflict (id) do nothing`,
      [DEMO],
    );
  }

  await sql(
    `update conversions
     set post_id = (select post_id from short_links where short_links.id = conversions.link_id),
         goal_id = (select id from conversion_goals where conversion_goals.business_id = conversions.business_id and conversion_goals.name = conversions.goal),
         entry = coalesce(nullif(entry, ''), 'pixel')
     where business_id = $1 and link_id is not null and post_id is null`,
    [DEMO],
  );

  await sql(
    `update conversions v
     set account_id = t.social_account_id,
         platform = t.platform
     from post_targets t
     where v.business_id = $1 and v.post_id = t.post_id and v.account_id is null
       and t.id = (
         select t2.id from post_targets t2
         where t2.post_id = v.post_id
         order by t2.platform
         limit 1
       )`,
    [DEMO],
  );

  const emailLinked = await sqlOne("select id from conversions where id = 'cnv_email_1'");
  if (!emailLinked) {
    await sql(
      `insert into conversions (id, business_id, goal, goal_id, value_cents, source, campaign_id, entry, created_at)
       values
       ('cnv_email_1', $1, 'order', 'gol_order', 1450, 'email', 'cmp_holiday', 'pixel', now() - interval '3 days'),
       ('cnv_email_2', $1, 'order', 'gol_order', 2200, 'email', 'cmp_holiday', 'pixel', now() - interval '2 days'),
       ('cnv_email_3', $1, 'class_signup', 'gol_class', 4500, 'email', 'cmp_class', 'manual', now() - interval '6 days'),
       ('cnv_offline_1', $1, 'wholesale_lead', 'gol_lead', 0, 'csv', null, 'csv', now() - interval '4 days')
       on conflict (id) do nothing`,
      [DEMO],
    );
  }
}
