import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { AnalyticsPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { loadMarketingSample } from "@/lib/marketing";
import { formatNumber } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/analytics",
  "PostRooted Analytics | Followers, Engagement, and Conversions",
  "See follower growth, engagement, and the path from a social post to a conversion in PostRooted.",
);

export const dynamic = "force-dynamic";

export default async function AnalyticsFeaturePage() {
  const sample = await loadMarketingSample();
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Analytics</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Engagement, followers, and the path from impression to conversion.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          These figures come from the Harbor & Pine sample workspace. They are product examples, not customer results. Starter keeps 30 days of history. Growth keeps a year and adds account comparison. Pro keeps unlimited history and full conversion attribution.
        </p>
        <div className="mt-10"><AnalyticsPreview sample={sample} /></div>
        <img src="/samples/cafe.jpg" alt="Coffee shop example used in the sample workspace" loading="lazy" className="mt-6 h-48 w-full rounded-3xl object-cover" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[var(--card)] p-4"><p className="text-sm text-[var(--muted)]">Reach</p><p className="serif text-3xl">{formatNumber(sample.totals.reach)}</p></div>
          <div className="rounded-2xl bg-[var(--card)] p-4"><p className="text-sm text-[var(--muted)]">Saves</p><p className="serif text-3xl">{formatNumber(sample.totals.saves)}</p></div>
          <div className="rounded-2xl bg-[var(--card)] p-4"><p className="text-sm text-[var(--muted)]">Shares</p><p className="serif text-3xl">{formatNumber(sample.totals.shares)}</p></div>
        </div>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
