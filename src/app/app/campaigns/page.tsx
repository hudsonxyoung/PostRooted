import { plain } from "@/lib/plain";
import Link from "next/link";
import { Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { campaignStats, emailCap, emailUsage } from "@/lib/email";
import { emailMode } from "@/lib/email-provider";
import { formatNumber } from "@/lib/queries";

export default async function CampaignsPage() {
  const ctx = await requireBusiness();
  const campaigns = await sql<{ id: string; name: string; subject: string; status: string; scheduled_at: string | null }>(
    "select id, name, subject, status, scheduled_at from email_campaigns where business_id = $1 order by created_at desc",
    [ctx.business.id],
  );
  const used = await emailUsage(ctx.business.id);
  const rows = [];
  for (const campaign of campaigns) {
    rows.push({ ...campaign, stats: await campaignStats(campaign.id, ctx.business.id) });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="serif text-4xl">Campaigns</h1>
          <p className="mt-1 text-[var(--muted)]">
            {formatNumber(used)} of {formatNumber(emailCap(ctx.business.plan))} emails used this month.
            {emailMode() === "mock" ? " Sending is in mock mode until a Resend key is added." : ""}
          </p>
        </div>
        <Link href="/app/campaigns/new" className="rounded-lg bg-[var(--pine)] px-4 py-2 text-sm text-white">New campaign</Link>
      </div>
      <div className="space-y-3">
        {rows.map((campaign) => (
          <Card key={campaign.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/app/campaigns/${campaign.id}`} className="serif text-2xl">{campaign.name}</Link>
                <p className="mt-1 text-sm text-[var(--muted)]">{campaign.subject} · {plain(campaign.status)}</p>
              </div>
              <p className="text-sm text-[var(--muted)]">
                {formatNumber(campaign.stats?.delivered ?? 0)} delivered · {formatNumber(campaign.stats?.opens ?? 0)} opens · {formatNumber(campaign.stats?.clicks ?? 0)} clicks
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
