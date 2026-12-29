import { sql, sqlOne } from "./db";
import type { PlatformId } from "./platforms";

export type AccountSummary = {
  id: string;
  platform: PlatformId;
  handle: string;
  display_name: string;
  followers: number;
  growth: number;
  posts: number;
  reach: number;
  impressions: number;
  interactions: number;
  engagement_rate: number;
  clicks: number;
  top_post: string | null;
  trend: number[];
};

export function rangeDays(value: string | string[] | undefined, maxDays: number | null = 90): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const days = Number(raw);
  const allowed = [7, 30, 90, 365, 3650];
  const chosen = allowed.includes(days) ? days : 30;
  if (maxDays != null && chosen > maxDays) return maxDays;
  return chosen;
}

export async function accountSummaries(businessId: string, days: number): Promise<AccountSummary[]> {
  const accounts = await sql<{
    id: string;
    platform: PlatformId;
    handle: string;
    display_name: string;
    followers: number;
  }>(
    "select id, platform, handle, display_name, followers from social_accounts where business_id = $1 order by platform, handle",
    [businessId],
  );

  const summaries: AccountSummary[] = [];
  for (const account of accounts) {
    const metrics = await sqlOne<{
      posts: number;
      reach: number;
      impressions: number;
      interactions: number;
    }>(
      `select
          count(distinct t.id)::int as posts,
          coalesce(sum(m.reach),0)::int as reach,
          coalesce(sum(m.impressions),0)::int as impressions,
          coalesce(sum(m.interactions),0)::int as interactions
       from post_targets t
       join posts p on p.id = t.post_id
       left join post_metrics m on m.post_target_id = t.id
       where t.business_id = $1 and t.social_account_id = $2 and t.status = 'published'
         and p.published_at >= now() - ($3::int || ' days')::interval`,
      [businessId, account.id, days],
    );
    const clicks = await sqlOne<{ n: number }>(
      `select count(*)::int as n
       from link_clicks c
       join post_targets t on t.post_id = c.post_id
       where c.business_id = $1 and t.social_account_id = $2
         and c.clicked_at >= now() - ($3::int || ' days')::interval`,
      [businessId, account.id, days],
    );
    const top = await sqlOne<{ caption: string }>(
      `select p.caption
       from post_targets t
       join posts p on p.id = t.post_id
       left join post_metrics m on m.post_target_id = t.id
       where t.business_id = $1 and t.social_account_id = $2 and t.status = 'published'
         and p.published_at >= now() - ($3::int || ' days')::interval
       order by coalesce(m.interactions,0) desc
       limit 1`,
      [businessId, account.id, days],
    );
    const trendRows = await sql<{ followers: number }>(
      `select followers from follower_snapshots
       where social_account_id = $1 and captured_on >= (now() - ($2::int || ' days')::interval)::date
       order by captured_on asc`,
      [account.id, days],
    );
    const trend = trendRows.map((row) => row.followers);
    const first = trend[0] ?? account.followers;
    const last = trend[trend.length - 1] ?? account.followers;
    const impressions = metrics?.impressions ?? 0;
    const interactions = metrics?.interactions ?? 0;
    summaries.push({
      ...account,
      growth: last - first,
      posts: metrics?.posts ?? 0,
      reach: metrics?.reach ?? 0,
      impressions,
      interactions,
      engagement_rate: impressions ? interactions / impressions : 0,
      clicks: clicks?.n ?? 0,
      top_post: top?.caption ?? null,
      trend,
    });
  }
  return summaries;
}

export async function accountPosts(businessId: string, accountId: string, days: number) {
  return sql<{
    id: string;
    caption: string;
    published_at: string | null;
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    reach: number;
    impressions: number;
    views: number;
    interactions: number;
  }>(
    `select p.id, p.caption, t.published_at,
            coalesce(m.likes,0) as likes, coalesce(m.comments,0) as comments, coalesce(m.shares,0) as shares,
            coalesce(m.saves,0) as saves, coalesce(m.reach,0) as reach, coalesce(m.impressions,0) as impressions,
            coalesce(m.views,0) as views, coalesce(m.interactions,0) as interactions
     from post_targets t
     join posts p on p.id = t.post_id
     left join post_metrics m on m.post_target_id = t.id
     where t.business_id = $1 and t.social_account_id = $2 and t.status = 'published'
       and p.published_at >= now() - ($3::int || ' days')::interval
     order by t.published_at desc`,
    [businessId, accountId, days],
  );
}
