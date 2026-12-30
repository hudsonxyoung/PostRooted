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
        <p className="text-sm text-[var(--pine)]">Email campaigns</p>
        <h1 className="serif mt-3 max-w-3xl text-5xl leading-tight">Send a campaign to the people who asked to hear from you.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
          Each workspace keeps its own contacts, lists, and tags. Campaigns include an unsubscribe link, a physical address, and a suppression list for bounces and complaints.
        </p>
        <div className="mt-8 grid overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--card)] md:grid-cols-2">
          <img src="/samples/bread.jpg" alt="Fresh loaves of bread and buns" className="aspect-[4/3] h-full w-full object-cover" />
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="text-xs text-[var(--muted)]">Example email from Sample Coffee Shop</p>
            <h2 className="serif mt-3 text-3xl">Fresh bread this Saturday</h2>
            <p className="mt-3 leading-7 text-[var(--muted)]">Hi Ada, the first loaves come out at 8am. Order ahead and we will set one aside for you.</p>
            <p className="mt-6"><span className="inline-block rounded-lg bg-[var(--pine)] px-4 py-2 text-sm font-medium text-white">Order ahead</span></p>
            <p className="mt-8 border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">18 Main Street, Portland, ME · Unsubscribe</p>
          </div>
        </div>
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
