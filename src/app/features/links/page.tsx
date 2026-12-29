import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { LinksPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { loadMarketingSample } from "@/lib/marketing";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/links",
  "PostRooted Links | Bio Page, Tracked Links, and Conversions",
  "Publish a bio page, share tracked links, and see which clicks become customers in PostRooted.",
);

export const dynamic = "force-dynamic";

export default async function LinksFeaturePage() {
  const sample = await loadMarketingSample();
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Links and bio</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">A bio page, tracked links, and the conversion that follows.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          Harbor & Pine’s public bio page is <Link href="/b/harbor-pine" className="underline">/b/harbor-pine</Link>. Starter includes 10 tracked links. Growth and Pro add the bio page, with 100 links on Growth and unlimited links on Pro.
        </p>
        <div className="mt-10"><LinksPreview sample={sample} /></div>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
