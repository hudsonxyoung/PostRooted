import { plain } from "@/lib/plain";
import { notFound } from "next/navigation";
import { Card, Stat } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { campaignStats } from "@/lib/email";
import { formatNumber } from "@/lib/queries";

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireBusiness();
  const { id } = await params;
  const campaign = await sqlOne<{ name: string; subject: string; status: string; html: string; preheader: string | null }>(
    "select name, subject, status, html, preheader from email_campaigns where id = $1 and business_id = $2",
    [id, ctx.business.id],
  );
  if (!campaign) notFound();
  const stats = await campaignStats(id, ctx.business.id);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">{campaign.name}</h1>
        <p className="mt-1 text-[var(--muted)]">{campaign.subject} · {plain(campaign.status)}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Delivered" value={formatNumber(stats?.delivered ?? 0)} />
        <Stat label="Opens" value={formatNumber(stats?.opens ?? 0)} />
        <Stat label="Clicks" value={formatNumber(stats?.clicks ?? 0)} />
        <Stat label="Bounces" value={formatNumber(stats?.bounces ?? 0)} />
        <Stat label="Unsubscribes" value={formatNumber(stats?.unsubscribes ?? 0)} />
      </div>
      <Card>
        <h2 className="serif text-2xl">Body</h2>
        {campaign.preheader ? <p className="mt-2 text-sm text-[var(--muted)]">{campaign.preheader}</p> : null}
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap text-sm">{campaign.html}</pre>
      </Card>
    </div>
  );
}
