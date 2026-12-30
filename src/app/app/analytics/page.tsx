import Link from "next/link";
import { AnalyticsRange } from "@/components/analytics-range";
import { MiniSpark } from "@/components/mini-spark";
import { PlatformMark } from "@/components/platform-marks";
import { Card, Stat } from "@/components/ui";
import { accountSummaries, rangeDays } from "@/lib/account-analytics";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { businessEmailStats } from "@/lib/email";
import { businessTotals, followerSeries, formatMoney, formatNumber, formatPct, funnel } from "@/lib/queries";
import { isPlatform, PLATFORM_META, type PlatformId } from "@/lib/platforms";
import { limitsFor } from "@/lib/plan-guard";
import { PlanLock } from "@/components/plan-lock";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string; platform?: string }> }) {
  const ctx = await requireBusiness();
  const params = await searchParams;
  const limits = limitsFor(ctx);
  const days = rangeDays(params.range, limits.analyticsDays);
  const platformFilter = typeof params.platform === "string" && isPlatform(params.platform) ? params.platform : "";
  const totals = await businessTotals(ctx.business.id, days, platformFilter);
  const pipe = await funnel(ctx.business.id, days);
  const accountsSummary = (await accountSummaries(ctx.business.id, days)).filter(
    (account) => !platformFilter || account.platform === platformFilter,
  );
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
     where t.business_id = $1 and t.status = 'published' and ($2 = '' or t.platform = $2)
     order by t.published_at desc
     limit 24`,
    [ctx.business.id, platformFilter],
  );
  const accounts = await sql<{ platform: PlatformId; followers: number }>(
    "select platform, followers from social_accounts where business_id = $1 and ($2 = '' or platform = $2)",
    [ctx.business.id, platformFilter],
  );
  const clicksBySource = await sql<{ source: string; n: number }>(
    "select source, count(*)::int as n from link_clicks where business_id = $1 group by source",
    [ctx.business.id],
  );
  const email = await businessEmailStats(ctx.business.id, days);

  const platforms = [...new Set(series.map((row) => row.platform))];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Analytics</h1>
        <p className="mt-1 text-[var(--muted)]">Engagement, followers, and the path from impression to conversion.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <AnalyticsRange
            days={days}
            platform={platformFilter}
            options={[7, 30, 90, 365, 3650]
              .filter((value) => limits.analyticsDays == null || value <= limits.analyticsDays)
              .map((value) => ({
                id: String(value),
                label: value === 3650 ? "All history" : value === 365 ? "Last year" : `Last ${value} days`,
              }))}
          />
          <Link href={`/app/analytics?range=${days}`} aria-current={platformFilter ? undefined : "true"} className={`rounded-full border px-3 py-1 ${platformFilter ? "border-[var(--line)] hover:bg-white" : "border-[var(--pine)] bg-white ring-2 ring-[var(--pine)]"}`}>All platforms</Link>
          {(["instagram", "facebook", "tiktok", "google", "linkedin", "x"] as PlatformId[]).map((platform) => (
            <Link
              key={platform}
              href={`/app/analytics?range=${days}&platform=${platform}`}
              aria-label={PLATFORM_META[platform].name}
              aria-current={platformFilter === platform ? "true" : undefined}
              title={PLATFORM_META[platform].name}
              className={`inline-flex items-center rounded-full border px-3 py-1 ${platformFilter === platform ? "border-[var(--pine)] bg-white ring-2 ring-[var(--pine)]" : "border-[var(--line)] hover:bg-white"}`}
            >
              <PlatformMark platform={platform} className="h-5 w-5" />
            </Link>
          ))}
        </div>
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
        {platformFilter ? <p className="mt-1 text-sm text-[var(--muted)]">This part counts every network together, because a post uses the same link everywhere it goes.</p> : null}
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            ["Impressions", pipe.impressions, "100%"],
            ["Link clicks", pipe.clicks, formatPct(pipe.clickRate)],
            ["Conversions", pipe.conversions, formatPct(pipe.conversionRate)],
          ].map(([label, value, rate]) => (
            <div key={String(label)} className="rounded-md bg-[var(--paper)] p-4">
              <p className="text-xs text-[var(--muted)]">{label}</p>
              <p className="serif mt-1 text-3xl">{formatNumber(Number(value))}</p>
              <p className="text-sm text-[var(--muted)]">{rate}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-[var(--muted)]">Attributed value {formatMoney(pipe.valueCents)}. Clicks by source: {clicksBySource.map((row) => `${row.source} ${row.n}`).join(" · ") || "none yet"}.</p>
      </Card>

      <Card>
        <h2 className="serif text-2xl">Followers</h2>
        {accounts.length === 0 ? <p className="mt-3 text-sm text-[var(--muted)]">{platformFilter ? `No ${PLATFORM_META[platformFilter].name} account is connected.` : "No accounts are connected yet."}</p> : null}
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
                <MiniSpark values={values} />
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Follower history: {values.length ? values.map((value) => formatNumber(value)).join(", ") : formatNumber(account.followers)}
                </p>
              </div>
            );
          })}
        </div>
        <p className="sr-only">{platforms.join(", ")}</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {accountsSummary.map((account) => (
          <Card key={account.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={`/app/analytics/${account.id}?range=${days}`} className="serif text-2xl">{PLATFORM_META[account.platform].name}</Link>
                <p className="text-sm text-[var(--muted)]">@{account.handle}</p>
              </div>
              <p className="text-sm">{formatNumber(account.followers)} · {account.growth >= 0 ? "+" : ""}{formatNumber(account.growth)}</p>
            </div>
            <MiniSpark values={account.trend} />
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="text-[var(--muted)]">Posts</dt><dd>{formatNumber(account.posts)}</dd></div>
              <div><dt className="text-[var(--muted)]">Reach</dt><dd>{formatNumber(account.reach)}</dd></div>
              <div><dt className="text-[var(--muted)]">Impressions</dt><dd>{formatNumber(account.impressions)}</dd></div>
              <div><dt className="text-[var(--muted)]">Engagement</dt><dd>{formatNumber(account.interactions)} · {formatPct(account.engagement_rate)}</dd></div>
              <div><dt className="text-[var(--muted)]">Link clicks</dt><dd>{formatNumber(account.clicks)}</dd></div>
              <div><dt className="text-[var(--muted)]">Top post</dt><dd className="truncate">{account.top_post ?? "None in this range"}</dd></div>
            </dl>
          </Card>
        ))}
      </div>

      {limits.accountComparison ? (
      <Card>
        <h2 className="serif text-2xl">Compare accounts</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-[var(--muted)]">
              <tr>
                {["Account", "Followers", "Growth", "Posts", "Reach", "Engagement", "Clicks"].map((heading) => (
                  <th key={heading} className="pb-2 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accountsSummary.map((account) => (
                <tr key={account.id} className="border-t border-[var(--line)]">
                  <td className="py-2 pr-3"><Link href={`/app/analytics/${account.id}?range=${days}`} className="underline">{PLATFORM_META[account.platform].name}</Link></td>
                  <td>{formatNumber(account.followers)}</td>
                  <td>{account.growth >= 0 ? "+" : ""}{formatNumber(account.growth)}</td>
                  <td>{formatNumber(account.posts)}</td>
                  <td>{formatNumber(account.reach)}</td>
                  <td>{formatPct(account.engagement_rate)}</td>
                  <td>{formatNumber(account.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      ) : (
        <PlanLock feature="Account comparison" plan={limits.label} />
      )}

      <Card>
        <h2 className="serif text-2xl">Per post</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-[var(--muted)]">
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
