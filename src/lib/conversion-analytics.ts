import { sql, sqlOne } from "./db";

export async function conversionBreakdown(businessId: string, days: number) {
  const totals = await sqlOne<{ n: number; value: number }>(
    `select count(*)::int as n, coalesce(sum(value_cents),0)::int as value
     from conversions
     where business_id = $1 and created_at >= now() - ($2::int || ' days')::interval`,
    [businessId, days],
  );
  const byGoal = await sql<{ label: string; n: number; value: number }>(
    `select goal as label, count(*)::int as n, coalesce(sum(value_cents),0)::int as value
     from conversions
     where business_id = $1 and created_at >= now() - ($2::int || ' days')::interval
     group by goal order by n desc`,
    [businessId, days],
  );
  const byPlatform = await sql<{ label: string; n: number; value: number }>(
    `select coalesce(platform, 'unattributed') as label, count(*)::int as n, coalesce(sum(value_cents),0)::int as value
     from conversions
     where business_id = $1 and created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by n desc`,
    [businessId, days],
  );
  const byAccount = await sql<{ label: string; n: number; value: number }>(
    `select coalesce(a.display_name, 'Unattributed') as label, count(*)::int as n, coalesce(sum(v.value_cents),0)::int as value
     from conversions v
     left join social_accounts a on a.id = v.account_id
     where v.business_id = $1 and v.created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by n desc`,
    [businessId, days],
  );
  const byPost = await sql<{ label: string; n: number; value: number }>(
    `select coalesce(p.caption, 'No post') as label, count(*)::int as n, coalesce(sum(v.value_cents),0)::int as value
     from conversions v
     left join posts p on p.id = v.post_id
     where v.business_id = $1 and v.created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by n desc
     limit 8`,
    [businessId, days],
  );
  const byCampaign = await sql<{ label: string; n: number; value: number }>(
    `select coalesce(c.name, 'No email campaign') as label, count(*)::int as n, coalesce(sum(v.value_cents),0)::int as value
     from conversions v
     left join email_campaigns c on c.id = v.campaign_id
     where v.business_id = $1 and v.created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by n desc`,
    [businessId, days],
  );
  const byLink = await sql<{ label: string; n: number; value: number }>(
    `select coalesce(l.label, 'No link') as label, count(*)::int as n, coalesce(sum(v.value_cents),0)::int as value
     from conversions v
     left join short_links l on l.id = v.link_id
     where v.business_id = $1 and v.created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by n desc`,
    [businessId, days],
  );
  const daily = await sql<{ day: string; n: number }>(
    `select created_at::date::text as day, count(*)::int as n
     from conversions
     where business_id = $1 and created_at >= now() - ($2::int || ' days')::interval
     group by 1 order by 1`,
    [businessId, days],
  );
  return { totals: totals ?? { n: 0, value: 0 }, byGoal, byPlatform, byAccount, byPost, byCampaign, byLink, daily };
}

export async function attributeClick(businessId: string, clickId: string | null) {
  if (!clickId) return { linkId: null as string | null, source: null as string | null, postId: null as string | null, accountId: null as string | null, platform: null as string | null };
  const click = await sqlOne<{ link_id: string; source: string; business_id: string; post_id: string | null }>(
    "select link_id, source, business_id, post_id from link_clicks where id = $1",
    [clickId],
  );
  if (!click || click.business_id !== businessId) {
    return { linkId: null, source: null, postId: null, accountId: null, platform: null };
  }
  const target = click.post_id
    ? await sqlOne<{ social_account_id: string | null; platform: string }>(
        "select social_account_id, platform from post_targets where post_id = $1 and business_id = $2 order by platform limit 1",
        [click.post_id, businessId],
      )
    : null;
  return {
    linkId: click.link_id,
    source: click.source,
    postId: click.post_id,
    accountId: target?.social_account_id ?? null,
    platform: target?.platform ?? null,
  };
}
