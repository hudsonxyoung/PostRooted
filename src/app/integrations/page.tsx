import { HelpChat } from "@/components/help-chat";
import { IntegrationsGrid } from "@/components/integrations-grid";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/integrations",
  "PostRooted Integrations | Social Networks, Media, Email, and Billing",
  "See the social networks, media libraries, email, conversion, and billing connections PostRooted supports.",
);

export default function IntegrationsPage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Integrations</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Connect the channels and tools a shop already uses.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          Social networks, media libraries, email, conversions, and billing all live in one list. Live social publishing stays in sample-data mode until each network’s developer app is approved.
        </p>
        <IntegrationsGrid />
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
