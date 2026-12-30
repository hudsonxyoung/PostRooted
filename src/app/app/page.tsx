import { plain } from "@/lib/plain";
import Link from "next/link";
import { SkeletonHandoff } from "@/components/motion";
import { Card, Stat } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { businessTotals, formatNumber, formatWhen, funnel } from "@/lib/queries";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

export default async function OverviewPage() {
  const ctx = await requireBusiness();
  const totals = await businessTotals(ctx.business.id, 30);
  const pipe = await funnel(ctx.business.id, 30);
  const upcoming = await sql<{ id: string; caption: string; scheduled_at: string; status: string }>(
    `select id, caption, scheduled_at, status from posts
     where business_id = $1 and status in ('scheduled','publishing')
     order by scheduled_at asc limit 5`,
    [ctx.business.id],
  );
  const accounts = await sql<{ platform: PlatformId; followers: number; handle: string }>(
    "select platform, followers, handle from social_accounts where business_id = $1 order by platform",
    [ctx.business.id],
  );

  return (
    <SkeletonHandoff>
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="serif text-4xl">Overview</h1>
          <p className="mt-1 text-[var(--muted)]">Last 30 days across every connected account.</p>
        </div>
        <Link href="/app/compose" className="rounded-lg bg-[var(--pine)] px-4 py-2 text-sm text-white">New post</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Impressions" value={formatNumber(totals.impressions)} />
        <Stat label="Interactions" value={formatNumber(totals.interactions)} hint={`${formatNumber(totals.likes)} likes`} />
        <Stat label="Link clicks" value={formatNumber(pipe.clicks)} />
        <Stat label="Conversions" value={formatNumber(pipe.conversions)} hint={`${(pipe.conversionRate * 100).toFixed(1)}% of clicks`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="serif text-2xl">Queue</h2>
          <ul className="mt-4 space-y-3">
            {upcoming.length === 0 ? <li className="text-sm text-[var(--muted)]">Nothing scheduled.</li> : null}
            {upcoming.map((post) => (
              <li key={post.id} className="border-b border-[var(--line)] pb-3">
                <p className="text-sm">{post.caption}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">{formatWhen(post.scheduled_at, ctx.business.timezone)} · {plain(post.status)}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="serif text-2xl">Accounts</h2>
          <ul className="mt-4 space-y-3">
            {accounts.map((account) => (
              <li key={account.platform} className="flex items-center justify-between text-sm">
                <span>{PLATFORM_META[account.platform].name} · @{account.handle}</span>
                <span className="text-[var(--muted)]">{formatNumber(account.followers)} followers</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
    </SkeletonHandoff>
  );
}
