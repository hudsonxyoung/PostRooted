import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { TeamPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/team",
  "PostRooted Team | Seats, Roles, and Post Approvals",
  "Invite teammates into one PostRooted business, with seats, roles, and post approvals on Growth and Pro.",
);

export default function TeamFeaturePage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Team</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Invite people into one business, and keep the others closed.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          Owners and admins create invite links. Starter is one seat, Growth includes 3, and Pro includes 10. Members can work in that workspace and cannot see another business. The demo stays on Pro so the full product is visible.
        </p>
        <div className="mt-10 max-w-xl"><TeamPreview /></div>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
