import { Card, Stat } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { businessEmailStats } from "@/lib/email";
import { businessTotals, followerSeries, formatMoney, formatNumber, formatPct, funnel } from "@/lib/queries";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

const SPARK_WIDTH = 320;
const SPARK_HEIGHT = 56;
const SPARK_PAD_X = 4;
const SPARK_PAD_Y = 8;

function FollowerSparkline({ values }: { values: number[] }) {
  if (values.length === 0) {
    return <div className="mt-2 h-14 overflow-hidden rounded-xl bg-[var(--paper)]" />;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const innerWidth = SPARK_WIDTH - SPARK_PAD_X * 2;
  const innerHeight = SPARK_HEIGHT - SPARK_PAD_Y * 2;
  const coords = values.map((value, index) => {
    const x =
      values.length === 1
        ? SPARK_WIDTH / 2
        : SPARK_PAD_X + (index / (values.length - 1)) * innerWidth;
    const y = SPARK_PAD_Y + (1 - (value - min) / span) * innerHeight;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = coords.join(" ");
  const area = `${SPARK_PAD_X},${SPARK_HEIGHT - SPARK_PAD_Y} ${line} ${SPARK_WIDTH - SPARK_PAD_X},${SPARK_HEIGHT - SPARK_PAD_Y}`;

  return (
    <div className="mt-2 h-14 overflow-hidden rounded-xl bg-[var(--paper)]">
      <svg
        viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
        width="100%"
        height={SPARK_HEIGHT}
        preserveAspectRatio="none"
        className="block h-14 w-full"
        aria-hidden="true"
      >
        <polygon points={area} fill="#1f6b4a" opacity="0.12" />
        <polyline
          fill="none"
          stroke="#1f6b4a"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          points={line}
        />
      </svg>
    </div>
  );
}

export default async function AnalyticsPage() {
  const ctx = await requireBusiness();
  const totals = await businessTotals(ctx.business.id);
  const pipe = await funnel(ctx.business.id);
  const series = await followerSeries(ctx.business.id);
  const posts = await sql<{
    id: string;
    caption: string;
    platform: PlatformId;
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    reach: number;
    impressions: number;
    views: number;
    interactions: number;
  }>(
    `select p.id, p.caption, t.platform,
            coalesce(m.likes,0) as likes, coalesce(m.comments,0) as comments, coalesce(m.shares,0) as shares,
            coalesce(m.saves,0) as saves, coalesce(m.reach,0) as reach, coalesce(m.impressions,0) as impressions,
            coalesce(m.views,0) as views, coalesce(m.interactions,0) as interactions
     from post_targets t
     join posts p on p.id = t.post_id
     left join post_metrics m on m.post_target_id = t.id
     where t.business_id = $1 and t.status = 'published'
     order by t.published_at desc
     limit 24`,
    [ctx.business.id],
  );
  const accounts = await sql<{ platform: PlatformId; followers: number }>(
    "select platform, followers from social_accounts where business_id = $1",
    [ctx.business.id],
  );
  const clicksBySource = await sql<{ source: string; n: number }>(
    "select source, count(*)::int as n from link_clicks where business_id = $1 group by source",
    [ctx.business.id],
  );
  const email = await businessEmailStats(ctx.business.id);

  const platforms = [...new Set(series.map((row) => row.platform))];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Analytics</h1>
        <p className="mt-1 text-[var(--muted)]">Engagement, followers, and the path from impression to conversion.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Reach" value={formatNumber(totals.reach)} />
        <Stat label="Views" value={formatNumber(totals.views)} />
        <Stat label="Saves" value={formatNumber(totals.saves)} />
        <Stat label="Shares" value={formatNumber(totals.shares)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Email delivered" value={formatNumber(email?.delivered ?? 0)} />
        <Stat label="Email opens" value={formatNumber(email?.opens ?? 0)} />
        <Stat label="Email clicks" value={formatNumber(email?.clicks ?? 0)} />
        <Stat label="Email bounces" value={formatNumber(email?.bounces ?? 0)} />
        <Stat label="Email unsubscribes" value={formatNumber(email?.unsubscribes ?? 0)} />
      </div>

      <Card>
        <h2 className="serif text-2xl">Click-to-conversion funnel</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            ["Impressions", pipe.impressions, "100%"],
            ["Link clicks", pipe.clicks, formatPct(pipe.clickRate)],
            ["Conversions", pipe.conversions, formatPct(pipe.conversionRate)],
          ].map(([label, value, rate]) => (
            <div key={String(label)} className="rounded-2xl bg-[var(--paper)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</p>
              <p className="serif mt-1 text-3xl">{formatNumber(Number(value))}</p>
              <p className="text-sm text-[var(--muted)]">{rate}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-[var(--muted)]">Attributed value {formatMoney(pipe.valueCents)}. Clicks by source: {clicksBySource.map((row) => `${row.source} ${row.n}`).join(" · ") || "none yet"}.</p>
      </Card>

      <Card>
        <h2 className="serif text-2xl">Followers</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {accounts.map((account) => {
            const points = series
              .filter((row) => row.platform === account.platform)
              .slice()
              .sort((a, b) => a.captured_on.localeCompare(b.captured_on));
            const values = points.map((point) => point.followers);
            const first = values[0] ?? account.followers;
            const last = values[values.length - 1] ?? account.followers;
            const delta = last - first;
            return (
              <div key={account.platform} className="min-w-0">
                <div className="flex justify-between gap-3 text-sm">
                  <span>{PLATFORM_META[account.platform].name}</span>
                  <span className="shrink-0">{formatNumber(last)} · {delta >= 0 ? "+" : ""}{formatNumber(delta)}</span>
                </div>
                <FollowerSparkline values={values} />
              </div>
            );
          })}
        </div>
        <p className="sr-only">{platforms.join(", ")}</p>
      </Card>

      <Card>
        <h2 className="serif text-2xl">Per post</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                {["Post", "Platform", "Likes", "Comments", "Shares", "Saves", "Reach", "Views"].map((heading) => (
                  <th key={heading} className="pb-2 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={`${post.id}-${post.platform}`} className="border-t border-[var(--line)]">
                  <td className="max-w-xs truncate py-2 pr-3">{post.caption}</td>
                  <td>{PLATFORM_META[post.platform].short}</td>
                  <td>{formatNumber(post.likes)}</td>
                  <td>{formatNumber(post.comments)}</td>
                  <td>{formatNumber(post.shares)}</td>
                  <td>{formatNumber(post.saves)}</td>
                  <td>{formatNumber(post.reach)}</td>
                  <td>{formatNumber(post.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
