import Link from "next/link";
import { notFound } from "next/navigation";
import { MiniSpark } from "@/components/mini-spark";
import { Card, Stat } from "@/components/ui";
import { accountPosts, accountSummaries, rangeDays } from "@/lib/account-analytics";
import { requireBusiness } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { formatNumber, formatPct } from "@/lib/queries";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";
import { limitsFor } from "@/lib/plan-guard";

export default async function AccountAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const ctx = await requireBusiness();
  const { accountId } = await params;
  const days = rangeDays((await searchParams).range, limitsFor(ctx).analyticsDays);
  const account = await sqlOne<{ id: string; platform: PlatformId; handle: string }>(
    "select id, platform, handle from social_accounts where id = $1 and business_id = $2",
    [accountId, ctx.business.id],
  );
  if (!account) notFound();
  const summary = (await accountSummaries(ctx.business.id, days)).find((row) => row.id === account.id);
  const posts = await accountPosts(ctx.business.id, account.id, days);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm"><Link href={`/app/analytics?range=${days}`} className="text-[var(--pine)] underline">Back to analytics</Link></p>
        <h1 className="serif mt-2 text-4xl">{PLATFORM_META[account.platform].name}</h1>
        <p className="mt-1 text-[var(--muted)]">@{account.handle} · last {days} days</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Followers" value={formatNumber(summary?.followers ?? 0)} hint={`${(summary?.growth ?? 0) >= 0 ? "+" : ""}${formatNumber(summary?.growth ?? 0)}`} />
        <Stat label="Posts" value={formatNumber(summary?.posts ?? 0)} />
        <Stat label="Reach" value={formatNumber(summary?.reach ?? 0)} />
        <Stat label="Engagement rate" value={formatPct(summary?.engagement_rate ?? 0)} />
      </div>
      <Card>
        <h2 className="serif text-2xl">Follower trend</h2>
        <MiniSpark values={summary?.trend ?? []} />
      </Card>
      <Card>
        <h2 className="serif text-2xl">Posts</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
              <tr>
                {["Post", "Likes", "Comments", "Shares", "Reach", "Impressions", "Engagement"].map((heading) => (
                  <th key={heading} className="pb-2 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-t border-[var(--line)]">
                  <td className="max-w-xs truncate py-2 pr-3">{post.caption}</td>
                  <td>{formatNumber(post.likes)}</td>
                  <td>{formatNumber(post.comments)}</td>
                  <td>{formatNumber(post.shares)}</td>
                  <td>{formatNumber(post.reach)}</td>
                  <td>{formatNumber(post.impressions)}</td>
                  <td>{formatNumber(post.interactions)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
