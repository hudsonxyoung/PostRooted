import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { HeroCalendar } from "@/components/hero-calendar";
import { HomeShowcase } from "@/components/home-showcase";
import { DemoButton, MarketingHeader } from "@/components/marketing-header";
import { PlatformMarks } from "@/components/platform-marks";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { HomeJsonLd } from "@/components/json-ld";
import { loadMarketingSample } from "@/lib/marketing";
import { PLAN_LIMITS } from "@/lib/platforms";
import { formatNumber } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sample = await loadMarketingSample();

  return (
    <div className="min-h-screen">
      <HomeJsonLd />
      <MarketingHeader />
      <main>
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 lg:pt-16">
          <p className="text-sm uppercase tracking-[0.18em] text-[var(--pine)]">For shops, studios, and local teams</p>
          <h1 className="serif mt-4 max-w-3xl text-5xl leading-[1.05] tracking-tight sm:text-6xl">
            Schedule the post. See what the click became.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--muted)]">
            PostRooted keeps all your social channels on one calendar, then follows each link through to a conversion.{" "}
            <Link href="/integrations" className="font-medium text-[var(--ink)] underline">See all integrations →</Link>
          </p>
          <div className="mt-8">
            <Button href="/signup" magnetic>Start free</Button>
          </div>
          <HeroCalendar />
        </section>

        <section className="bg-[var(--card)] py-20">
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">One workspace</p>
            <h2 className="serif mt-3 max-w-3xl text-4xl leading-tight sm:text-5xl">Run every channel from one place.</h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">
              Plan the week, read the results, follow the click, send the campaign, and ask Ashlyn without switching tools.
            </p>
            <HomeShowcase
              clicks={formatNumber(sample.pipe.clicks)}
              conversions={formatNumber(sample.pipe.conversions)}
              reach={formatNumber(sample.totals.reach)}
            />
          </div>
        </section>

        <section className="border-y border-[var(--line)] bg-[var(--paper)] py-16" aria-label="Supported platforms">
          <p className="mb-6 text-center text-sm text-[var(--muted)]">Connect the six networks a local business already posts to.</p>
          <PlatformMarks />
        </section>

        <section className="bg-[var(--card)] py-20" id="pricing">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Pricing</p>
                <h2 className="serif mt-3 text-4xl">Three plans, with Growth as the most popular.</h2>
              </div>
              <Link href="/pricing" className="text-sm text-[var(--pine)] underline">See full pricing</Link>
            </div>
            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              {Object.entries(PLAN_LIMITS).map(([id, plan]) => (
                <Link key={id} href="/pricing" className={`rounded-3xl border bg-[var(--paper)] p-6 ${id === "growth" ? "border-[var(--pine)] ring-2 ring-[var(--pine)]" : "border-[var(--line)]"}`}>
                  {id === "growth" ? <p className="text-xs uppercase tracking-[0.14em] text-[var(--pine)]">Most popular</p> : null}
                  <h3 className="mt-1 text-sm text-[var(--muted)]">{plan.label}</h3>
                  <p className="serif mt-2 text-4xl">${plan.price}<span className="text-base text-[var(--muted)]">/mo</span></p>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--paper)] py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-2">
            <div className="relative min-h-[22rem]">
              <img src="/samples/boutique.jpg" alt="Boutique example" className="h-72 w-full rounded-[2rem] object-cover" />
              <div className="absolute -bottom-4 left-4 right-8 rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg sm:left-8 sm:right-16">
                <p className="text-xs text-[var(--muted)]">Harbor & Pine bio page</p>
                <p className="serif mt-1 text-2xl">Order ahead</p>
                <p className="mt-2 text-sm text-[var(--muted)]">/b/harbor-pine · tracked with pr_click</p>
              </div>
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Links and bio</p>
              <h2 className="serif mt-3 text-4xl leading-tight">Give every post a link you can follow.</h2>
              <ul className="mt-6 space-y-3 text-sm leading-6">
                {[
                  "Tracked links record the click and keep older tracking URLs working.",
                  "The bio page gathers the order, booking, and menu links in one place.",
                  "Conversion goals show which post, link, or campaign led to the result.",
                  "The sample shop at /demo/shop can record an order from the demo.",
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-0.5 text-[var(--pine)]">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/features/links" className="mt-6 inline-block text-sm text-[var(--pine)] underline">See links and bio</Link>
            </div>
          </div>
        </section>

        <section className="bg-[var(--pine)] py-20 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-sm uppercase tracking-[0.16em] text-white">Sample workspace</p>
              <p className="serif mt-3 text-6xl">{formatNumber(sample.pipe.clicks)}</p>
              <p className="mt-2 text-white">tracked clicks in the Harbor & Pine demo data, not a customer result.</p>
            </div>
            <blockquote className="rounded-[2rem] bg-white/10 p-6">
              <p className="serif text-2xl leading-9">“We queued the week on Monday, then checked which pastry post sent people to the order link.”</p>
              <footer className="mt-4 text-sm text-white">Sample note from the Harbor & Pine demo. Not a real customer or company.</footer>
            </blockquote>
          </div>
        </section>

        <section className="bg-[var(--paper-2)] py-20">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="serif text-4xl">Open the sample, or start your own calendar.</h2>
              <p className="mt-3 max-w-xl text-[var(--muted)]">Demo mode, nothing is actually posted. A new business gets its own workspace after signup.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/signup" magnetic>Start free</Button>
              <DemoButton />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
