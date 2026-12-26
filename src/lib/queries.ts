import { sql, sqlOne } from "./db";

export type MetricTotals = {
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  impressions: number;
  views: number;
  interactions: number;
};

const ZERO: MetricTotals = {
  likes: 0,
  comments: 0,
  shares: 0,
  saves: 0,
  reach: 0,
  impressions: 0,
  views: 0,
  interactions: 0,
};

export async function businessTotals(businessId: string, sinceDays?: number): Promise<MetricTotals> {
  const row = await sqlOne<MetricTotals>(
    `select
        coalesce(sum(m.likes),0)::int as likes,
        coalesce(sum(m.comments),0)::int as comments,
        coalesce(sum(m.shares),0)::int as shares,
        coalesce(sum(m.saves),0)::int as saves,
        coalesce(sum(m.reach),0)::int as reach,
        coalesce(sum(m.impressions),0)::int as impressions,
        coalesce(sum(m.views),0)::int as views,
        coalesce(sum(m.interactions),0)::int as interactions
     from post_metrics m
     join post_targets t on t.id = m.post_target_id
     join posts p on p.id = t.post_id
     where m.business_id = $1
       and ($2::int is null or p.published_at >= now() - ($2::int || ' days')::interval)`,
    [businessId, sinceDays ?? null],
  );
  return row ?? ZERO;
}

export async function funnel(businessId: string, sinceDays?: number) {
  const totals = await businessTotals(businessId, sinceDays);
  const clicks = await sqlOne<{ n: number }>(
    `select count(*)::int as n from link_clicks
     where business_id = $1
       and ($2::int is null or clicked_at >= now() - ($2::int || ' days')::interval)`,
    [businessId, sinceDays ?? null],
  );
  const conversions = await sqlOne<{ n: number; value: number }>(
    `select count(*)::int as n, coalesce(sum(value_cents),0)::int as value
     from conversions
     where business_id = $1
       and ($2::int is null or created_at >= now() - ($2::int || ' days')::interval)`,
    [businessId, sinceDays ?? null],
  );
  const clickCount = clicks?.n ?? 0;
  const conversionCount = conversions?.n ?? 0;
  return {
    impressions: totals.impressions,
    clicks: clickCount,
    conversions: conversionCount,
    valueCents: conversions?.value ?? 0,
    clickRate: totals.impressions ? clickCount / totals.impressions : 0,
    conversionRate: clickCount ? conversionCount / clickCount : 0,
  };
}

export async function followerSeries(businessId: string) {
  return sql<{ platform: string; captured_on: string; followers: number }>(
    `select a.platform, s.captured_on::text as captured_on, s.followers
     from follower_snapshots s
     join social_accounts a on a.id = s.social_account_id
     where s.business_id = $1
     order by s.captured_on asc`,
    [businessId],
  );
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function formatWhen(value: string | Date | null, timeZone = "America/New_York"): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function zonedParts(value: Date, timeZone: string): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(value);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return { year: read("year"), month: read("month"), day: read("day") };
}
