import { notFound } from "next/navigation";
import { Card, Stat } from "@/components/ui";
import { ready, sql, sqlOne } from "@/lib/db";
import { businessEmailStats } from "@/lib/email";
import { businessTotals, formatNumber, formatPct, funnel } from "@/lib/queries";

export default async function SharedReportPage({ params }: { params: Promise<{ token: string }> }) {
  await ready();
  const { token } = await params;
  const business = await sqlOne<{ id: string; name: string; plan: string | null; is_demo: boolean }>(
    "select id, name, plan, is_demo from businesses where report_token = $1",
    [token],
  );
  if (!business) notFound();
  const { planLimits } = await import("@/lib/platforms");
  if (!planLimits(business.plan, business.is_demo).shareReports) notFound();
  const totals = await businessTotals(business.id, 7);
  const pipe = await funnel(business.id, 7);
  const email = await businessEmailStats(business.id, 7);
  const top = await sql<{ caption: string; interactions: number }>(
    `select p.caption, coalesce(sum(m.interactions),0)::int as interactions
     from posts p
     join post_targets t on t.post_id = p.id
     left join post_metrics m on m.post_target_id = t.id
     where p.business_id = $1 and p.published_at >= now() - interval '7 days'
     group by p.id
     order by interactions desc
     limit 5`,
    [business.id],
  );

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-12">
      <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Shared weekly report</p>
      <h1 className="serif text-4xl">{business.name}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Impressions" value={formatNumber(totals.impressions)} />
        <Stat label="Interactions" value={formatNumber(totals.interactions)} />
        <Stat label="Clicks" value={formatNumber(pipe.clicks)} />
        <Stat label="Conversion rate" value={formatPct(pipe.conversionRate)} />
        <Stat label="Email delivered" value={formatNumber(email?.delivered ?? 0)} />
        <Stat label="Email opens" value={formatNumber(email?.opens ?? 0)} />
      </div>
      <Card>
        <h2 className="serif text-2xl">Top posts</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {top.map((post) => (
            <li key={post.caption} className="flex justify-between gap-4">
              <span>{post.caption}</span>
              <span className="text-[var(--muted)]">{formatNumber(post.interactions)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
