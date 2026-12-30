import { plain } from "@/lib/plain";
import Link from "next/link";
import { Card, Stat } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { accountSummaries } from "@/lib/account-analytics";
import { conversionBreakdown } from "@/lib/conversion-analytics";
import { businessEmailStats } from "@/lib/email";
import { businessTotals, formatMoney, formatNumber, formatPct, funnel } from "@/lib/queries";
import { PLATFORM_META } from "@/lib/platforms";
import { limitsFor } from "@/lib/plan-guard";
import { PlanLock } from "@/components/plan-lock";

export default async function ReportsPage() {
  const ctx = await requireBusiness();
  const totals = await businessTotals(ctx.business.id, 7);
  const pipe = await funnel(ctx.business.id, 7);
  const email = await businessEmailStats(ctx.business.id, 7);
  const accounts = await accountSummaries(ctx.business.id, 7);
  const conversions = await conversionBreakdown(ctx.business.id, 7);
  const top = await sql<{ caption: string; interactions: number }>(
    `select p.caption, coalesce(sum(m.interactions),0)::int as interactions
     from posts p
     join post_targets t on t.post_id = p.id
     left join post_metrics m on m.post_target_id = t.id
     where p.business_id = $1 and p.published_at >= now() - interval '7 days'
     group by p.id
     order by interactions desc
     limit 5`,
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="serif text-4xl">Weekly report</h1>
          <p className="mt-1 text-[var(--muted)]">Last 7 days for {ctx.business.name}.</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/reports/csv" className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm">Export CSV</a>
          <a href="/api/reports/pdf" className="rounded-lg bg-[var(--pine)] px-4 py-2 text-sm text-white">Export PDF</a>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Impressions" value={formatNumber(totals.impressions)} />
        <Stat label="Interactions" value={formatNumber(totals.interactions)} />
        <Stat label="Clicks" value={formatNumber(pipe.clicks)} />
        <Stat label="Conversion rate" value={formatPct(pipe.conversionRate)} hint={formatMoney(pipe.valueCents)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Email delivered" value={formatNumber(email?.delivered ?? 0)} />
        <Stat label="Email opens" value={formatNumber(email?.opens ?? 0)} />
        <Stat label="Email clicks" value={formatNumber(email?.clicks ?? 0)} />
        <Stat label="Email bounces" value={formatNumber(email?.bounces ?? 0)} />
        <Stat label="Email unsubscribes" value={formatNumber(email?.unsubscribes ?? 0)} />
      </div>
      <Card>
        <h2 className="serif text-2xl">Accounts this week</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {accounts.map((account) => (
            <li key={account.id} className="flex justify-between gap-3">
              <span>{PLATFORM_META[account.platform].name}</span>
              <span className="text-[var(--muted)]">{formatNumber(account.posts)} posts · {formatNumber(account.reach)} reach · {formatPct(account.engagement_rate)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="serif text-2xl">Conversions this week</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{formatNumber(conversions.totals.n)} conversions · {formatMoney(conversions.totals.value)}</p>
        <ul className="mt-3 space-y-2 text-sm">
          {conversions.byGoal.map((row) => (
            <li key={row.label} className="flex justify-between gap-3"><span>{plain(row.label)}</span><span className="text-[var(--muted)]">{formatNumber(row.n)}</span></li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="serif text-2xl">Top posts this week</h2>
        <ul className="mt-4 space-y-3">
          {top.length === 0 ? <li className="text-sm text-[var(--muted)]">No published posts in the last 7 days.</li> : null}
          {top.map((post) => (
            <li key={post.caption} className="flex justify-between gap-4 text-sm">
              <span>{post.caption}</span>
              <span className="text-[var(--muted)]">{formatNumber(post.interactions)}</span>
            </li>
          ))}
        </ul>
      </Card>
      {limitsFor(ctx).shareReports ? (
        ctx.demo ? null : (
          <Card>
            <h2 className="serif text-2xl">Share this report</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">Anyone with the link can open the weekly view. On a private published app, they still need access to the app.</p>
            <p className="mt-3 text-sm">
              <Link className="underline" href={`/r/${ctx.business.report_token}`}>/r/{ctx.business.report_token}</Link>
            </p>
          </Card>
        )
      ) : (
        <PlanLock feature="Shareable report links" plan={limitsFor(ctx).label} />
      )}
    </div>
  );
}
