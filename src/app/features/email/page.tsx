import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { PLAN_LIMITS } from "@/lib/platforms";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/features/email",
  "PostRooted Email | Opted-In Campaigns and Unsubscribe Links",
  "Send opted-in email campaigns from PostRooted, with consent, unsubscribe links, and a suppression list.",
);

export default function EmailFeaturePage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Email campaigns</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Send a campaign to the people who asked to hear from you.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          Each workspace keeps its own contacts, lists, and tags. Campaigns include an unsubscribe link, a physical address, and a suppression list for bounces and complaints.
        </p>
        <img src="/samples/pastry.jpg" alt="Example campaign photo" className="mt-8 h-56 w-full rounded-3xl object-cover" />
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {Object.values(PLAN_LIMITS).map((plan) => (
            <li key={plan.label} className="rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
              <h2 className="serif text-2xl">{plan.label}</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">{plan.emails.toLocaleString()} campaign emails a month · {plan.contacts.toLocaleString()} contacts · {plan.senderDomain ? "sender domain verification" : "shared sender only"}.</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm leading-6 text-[var(--muted)]">
          A business can verify its own sending domain. Until that domain is verified, campaigns use the shared PostRooted sender. Opens, clicks, bounces, and unsubscribes show up in analytics and the weekly report.
        </p>
        <p className="mt-8 text-sm"><Link href="/pricing" className="text-[var(--pine)] underline">See pricing</Link></p>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
