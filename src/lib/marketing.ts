import { ready, sql, sqlOne } from "@/lib/db";
import { businessTotals, followerSeries, funnel } from "@/lib/queries";
import type { PlatformId } from "@/lib/platforms";

export const DEMO_BUSINESS = "biz_harbor";

export async function loadMarketingSample() {
  await ready();
  const totals = await businessTotals(DEMO_BUSINESS, 30);
  const pipe = await funnel(DEMO_BUSINESS, 30);
  const queue = await sql<{ caption: string; scheduled_at: string; platforms: string }>(
    `select p.caption, p.scheduled_at, coalesce(string_agg(t.platform, ','), '') as platforms
     from posts p
     left join post_targets t on t.post_id = p.id
     where p.business_id = $1 and p.status = 'scheduled'
     group by p.id
     order by p.scheduled_at asc
     limit 4`,
    [DEMO_BUSINESS],
  );
  const accounts = await sql<{ platform: PlatformId; handle: string; followers: number }>(
    "select platform, handle, followers from social_accounts where business_id = $1 order by followers desc",
    [DEMO_BUSINESS],
  );
  const links = await sql<{ label: string; code: string; clicks: number; conversions: number }>(
    `select l.label, l.code,
            (select count(*)::int from link_clicks c where c.link_id = l.id) as clicks,
            (select count(*)::int from conversions v where v.link_id = l.id) as conversions
     from short_links l
     where l.business_id = $1
     order by clicks desc
     limit 4`,
    [DEMO_BUSINESS],
  );
  const bio = await sqlOne<{ headline: string; bio: string }>(
    "select headline, bio from bio_pages where business_id = $1",
    [DEMO_BUSINESS],
  );
  const bioLinks = await sql<{ label: string }>(
    "select label from bio_links where business_id = $1 order by sort_order",
    [DEMO_BUSINESS],
  );
  const topPosts = await sql<{ caption: string; interactions: number }>(
    `select p.caption, coalesce(sum(m.interactions),0)::int as interactions
     from posts p
     left join post_metrics m on m.post_target_id in (select id from post_targets where post_id = p.id)
     where p.business_id = $1 and p.status = 'published'
     group by p.id
     order by interactions desc
     limit 3`,
    [DEMO_BUSINESS],
  );
  const series = await followerSeries(DEMO_BUSINESS);
  return { totals, pipe, queue, accounts, links, bio, bioLinks, topPosts, series };
}
