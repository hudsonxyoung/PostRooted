import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { CalendarPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { loadMarketingSample } from "@/lib/marketing";
import { PLATFORM_META } from "@/lib/platforms";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/publishing",
  "PostRooted Publishing | One Calendar for Every Social Account",
  "Schedule posts once and publish them across connected social accounts from the PostRooted calendar.",
);

export const dynamic = "force-dynamic";

export default async function PublishingFeaturePage() {
  const sample = await loadMarketingSample();
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Publishing</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Schedule once, then let the queue publish.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          A post can target any connected account. Starter includes 30 scheduled posts a month and 3 accounts. Growth includes 150 posts and all six platforms. Pro includes unlimited posts and more than one account per platform. Ashlyn can answer publishing questions with AI on every plan.
        </p>
        <div className="mt-10 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <CalendarPreview sample={sample} />
          <div className="overflow-hidden rounded-[2rem] border border-[var(--line)] bg-white">
            <img src="/samples/coffee.jpg" alt="Example Instagram-style post" className="aspect-square w-full object-cover" />
            <p className="p-4 text-sm">Maple latte is back. A sample post preview, not a customer result.</p>
          </div>
        </div>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sample.accounts.map((account) => (
            <li key={account.platform} className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 text-sm">
              {PLATFORM_META[account.platform].name} · @{account.handle}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm"><Link href="/#pricing" className="text-[var(--pine)] underline">See pricing</Link></p>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
