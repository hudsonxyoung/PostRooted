import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { ReportsPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { loadMarketingSample } from "@/lib/marketing";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/reports",
  "PostRooted Reports | Weekly CSV and PDF Summaries",
  "Export a weekly PostRooted report as CSV or PDF, with a shareable link on Growth and Pro.",
);

export const dynamic = "force-dynamic";

export default async function ReportsFeaturePage() {
  const sample = await loadMarketingSample();
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Reports</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">A weekly report you can export as CSV or PDF.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          The sample report ranks Harbor & Pine posts by interactions. Every plan can export CSV and PDF. Growth adds a shareable link. Pro adds white-label reports and weekly delivery.
        </p>
        <div className="mt-10"><ReportsPreview sample={sample} /></div>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
