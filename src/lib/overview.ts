import type { BusinessContext } from "./auth";
import { sql, sqlOne } from "./db";
import { canCompare, OVERVIEW_DAYS, postLimitNear, setupSteps, type SetupStep } from "./overview-rules";
import { limitsFor, postsThisMonth } from "./plan-guard";
import { PLATFORM_META, type PlatformId } from "./platforms";
import { userIsVerified } from "./verify";

export type PeriodTotals = { impressions: number; interactions: number; clicks: number; conversions: number };
export type Attention = { id: string; title: string; detail: string; href: string; action: string };

/** Totals for one stretch of time, counted back from now. */
async function periodTotals(businessId: string, fromDaysAgo: number, toDaysAgo: number): Promise<PeriodTotals> {
  const row = await sqlOne<PeriodTotals>(
    `with span as (
       select now() - $2::int * interval '1 day' as since, now() - $3::int * interval '1 day' as until
     ), results as (
       select coalesce(sum(m.impressions), 0)::int as impressions, coalesce(sum(m.interactions), 0)::int as interactions
       from post_metrics m
       join post_targets t on t.id = m.post_target_id
       join posts p on p.id = t.post_id, span
       where m.business_id = $1 and p.published_at >= span.since and p.published_at < span.until
     )
     select results.impressions, results.interactions,
       (select count(*)::int from link_clicks, span where business_id = $1 and clicked_at >= span.since and clicked_at < span.until) as clicks,
       (select count(*)::int from conversions, span where business_id = $1 and created_at >= span.since and created_at < span.until) as conversions
     from results`,
    [businessId, fromDaysAgo, toDaysAgo],
  );
  return row ?? { impressions: 0, interactions: 0, clicks: 0, conversions: 0 };
}

async function attention(ctx: BusinessContext): Promise<Attention[]> {
  const businessId = ctx.business.id;
  const limits = limitsFor(ctx);
  const [failed, waiting, expiring, used] = await Promise.all([
    sql<{ id: string; caption: string; platforms: string }>(
      `select p.id, p.caption, string_agg(distinct t.platform, ',') as platforms
       from post_targets t join posts p on p.id = t.post_id
       where t.business_id = $1 and t.status = 'failed' and p.scheduled_at > now() - interval '14 days'
       group by p.id order by p.scheduled_at desc limit 3`,
      [businessId],
    ),
    sqlOne<{ n: number }>("select count(*)::int as n from posts where business_id = $1 and status = 'pending_approval'", [businessId]),
    // Facebook and Instagram post with a Page key that outlives the saved sign-in date, so that date would be a false alarm.
    sql<{ id: string; platform: PlatformId; handle: string; expired: boolean }>(
      `select id, platform, handle, token_expires_at <= now() as expired from social_accounts
       where business_id = $1 and mode = 'live' and platform not in ('facebook', 'instagram') and refresh_token is null and token_expires_at < now() + interval '7 days'
       order by token_expires_at`,
      [businessId],
    ),
    postsThisMonth(businessId),
  ]);

  const items: Attention[] = expiring.map((account) => ({
    id: account.id,
    title: account.expired
      ? `Reconnect ${PLATFORM_META[account.platform].name}`
      : `${PLATFORM_META[account.platform].name} needs reconnecting soon`,
    detail: account.expired
      ? `Posts to @${account.handle} cannot go out until you sign in to it again.`
      : `The connection to @${account.handle} runs out within a week.`,
    href: "/app/accounts",
    action: "Reconnect",
  }));
  for (const post of failed) {
    const names = post.platforms.split(",").map((platform) => PLATFORM_META[platform as PlatformId]?.name ?? platform);
    items.push({
      id: post.id,
      title: `A post did not go out on ${new Intl.ListFormat("en-US").format(names)}`,
      detail: post.caption,
      href: "/app/compose",
      action: "Write it again",
    });
  }
  const count = waiting?.n ?? 0;
  if (count > 0) {
    const approver = limits.approvals && (ctx.role === "owner" || ctx.role === "admin");
    items.push({
      id: "approvals",
      title: count === 1 ? "1 post is waiting for approval" : `${count} posts are waiting for approval`,
      detail: !limits.approvals
        ? `Approvals are part of Pro, and you are on ${limits.label}. Upgrade to approve, or delete them from the calendar.`
        : approver
          ? "Nothing goes out until you approve it."
          : "An owner or admin needs to approve this first.",
      href: "/app/calendar",
      action: approver ? "Review" : "See calendar",
    });
  }
  if (postLimitNear(used, limits.postsPerMonth)) {
    items.push({
      id: "limit",
      title: `You have used ${used} of ${limits.postsPerMonth} posts this month`,
      detail: `The ${limits.label} plan starts a new count on the 1st.`,
      href: "/app/billing",
      action: "See plans",
    });
  }
  return items;
}

async function setup(ctx: BusinessContext): Promise<SetupStep[]> {
  if (ctx.demo) return [];
  const [verified, counts] = await Promise.all([
    userIsVerified(ctx.user.id),
    sqlOne<{ accounts: number; posts: number; links: number }>(
      `select (select count(*)::int from social_accounts where business_id = $1) as accounts,
              (select count(*)::int from posts where business_id = $1 and status <> 'draft') as posts,
              (select count(*)::int from short_links where business_id = $1) as links`,
      [ctx.business.id],
    ),
  ]);
  const steps = setupSteps({ verified, accounts: counts?.accounts ?? 0, posts: counts?.posts ?? 0, links: counts?.links ?? 0 });
  return steps.every((step) => step.done) ? [] : steps;
}

export async function loadOverview(ctx: BusinessContext) {
  const businessId = ctx.business.id;
  const business = await sqlOne<{ created_at: string }>("select created_at from businesses where id = $1", [businessId]);
  const compare = business ? canCompare({ createdAt: business.created_at, analyticsDays: limitsFor(ctx).analyticsDays }) : false;
  const [now, before, needs, steps, upcoming, top, accounts] = await Promise.all([
    periodTotals(businessId, OVERVIEW_DAYS, 0),
    compare ? periodTotals(businessId, OVERVIEW_DAYS * 2, OVERVIEW_DAYS) : null,
    attention(ctx),
    setup(ctx),
    sql<{ id: string; caption: string; scheduled_at: string; platforms: string }>(
      `select p.id, p.caption, p.scheduled_at, coalesce(string_agg(t.platform, ',' order by t.platform), '') as platforms
       from posts p left join post_targets t on t.post_id = p.id
       where p.business_id = $1 and p.status in ('scheduled', 'publishing')
       group by p.id order by p.scheduled_at asc limit 5`,
      [businessId],
    ),
    sql<{ id: string; caption: string; media_id: string | null; media_kind: string; published_at: string; interactions: number; impressions: number }>(
      `select p.id, p.caption, p.media_id, p.media_kind, p.published_at,
              sum(m.interactions)::int as interactions, sum(m.impressions)::int as impressions
       from posts p
       join post_targets t on t.post_id = p.id
       join post_metrics m on m.post_target_id = t.id
       where p.business_id = $1 and p.published_at >= now() - $2::int * interval '1 day'
       group by p.id having sum(m.interactions) > 0
       order by sum(m.interactions) desc limit 3`,
      [businessId, OVERVIEW_DAYS],
    ),
    sql<{ id: string; platform: PlatformId; handle: string; followers: number; earlier: number | null }>(
      `select a.id, a.platform, a.handle, a.followers,
              (select s.followers from follower_snapshots s
               where s.social_account_id = a.id and s.captured_on >= current_date - $2::int
               order by s.captured_on asc limit 1) as earlier
       from social_accounts a where a.business_id = $1 order by a.platform, a.handle`,
      [businessId, OVERVIEW_DAYS],
    ),
  ]);
  return { now, before, attention: needs, steps, upcoming, top, accounts };
}
