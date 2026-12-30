import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { signupsOpen, startLabel } from "@/lib/signups";
import { HeroCalendar } from "@/components/hero-calendar";
import { HomeShowcase } from "@/components/home-showcase";
import { DemoButton, MarketingHeader } from "@/components/marketing-header";
import { Magnetic } from "@/components/motion";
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
    <div className="relative isolate min-h-screen overflow-x-clip">
      <HomeJsonLd />
      <MarketingHeader />
      <main>
        <div className="hero-fade">
          <section className="mx-auto max-w-6xl px-6 pb-20 pt-10 text-center lg:pt-14">
            <h1 className="serif relative z-20 mx-auto max-w-4xl text-5xl leading-[1.05] tracking-tight sm:text-7xl">
              All your posts, one calendar
            </h1>
            <div className="relative mt-8">
              <Magnetic>
                <Link href="/signup" className="inline-flex rounded-lg bg-[var(--pine)] px-7 py-3 text-base font-medium text-white hover:bg-[var(--pine-dark)]">{startLabel()}</Link>
              </Magnetic>
              {/* The sky is cut out, and the photo hangs from the button so a peak always covers its lower edge. */}
              <img
                src="/hero-mountains-2000.webp"
                srcSet="/hero-mountains-1000.webp 1000w, /hero-mountains-2000.webp 2000w"
                sizes="(max-width: 640px) 1000px, 100vw"
                alt=""
                fetchPriority="high"
                className="hero-photo"
              />
            </div>
            <div className="relative z-20 pt-16 text-left sm:pt-28 lg:pt-40"><HeroCalendar /></div>
          </section>
        </div>

        <section className="bg-[var(--card)] py-20">
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-sm text-[var(--pine)]">One workspace</p>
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
          <PlatformMarks />
          <p className="mt-6 text-center text-sm">
            <Link href="/integrations" className="font-medium text-[var(--pine)] underline">See all integrations</Link>
          </p>
        </section>

        <section className="bg-[var(--card)] py-20" id="pricing">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-[var(--pine)]">Pricing</p>
                <h2 className="serif mt-3 text-4xl">Three plans, with Growth as the most popular.</h2>
              </div>
              <Link href="/pricing" className="text-sm text-[var(--pine)] underline">See full pricing</Link>
            </div>
            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              {Object.entries(PLAN_LIMITS).map(([id, plan]) => (
                <Link key={id} href="/pricing" className={`rounded-lg border bg-[var(--paper)] p-6 ${id === "growth" ? "border-[var(--pine)] ring-2 ring-[var(--pine)]" : "border-[var(--line)]"}`}>
                  {id === "growth" ? <p className="text-xs text-[var(--pine)]">Most popular</p> : null}
                  <h3 className="mt-1 text-sm text-[var(--muted)]">{plan.label}</h3>
                  <p className="serif mt-2 text-4xl">${plan.price}<span className="text-base text-[var(--muted)]"> a month</span></p>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--paper)] py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 lg:grid-cols-2">
            <div className="relative min-h-[22rem]">
              <img src="/samples/fitting-room.jpg" alt="Clothing shop with plants by the fitting room" className="h-72 w-full rounded-sm object-cover" />
              <div className="absolute -bottom-4 left-4 right-8 rounded-lg border border-[var(--line)] bg-white p-4 shadow-lg sm:left-8 sm:right-16">
                <p className="text-xs text-[var(--muted)]">Your bio page</p>
                <p className="serif mt-1 text-2xl">Order ahead</p>
                <p className="mt-2 text-sm text-[var(--muted)]">See how many people tapped it, and how many ordered.</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-[var(--pine)]">Links and bio</p>
              <h2 className="serif mt-3 text-4xl leading-tight">Give every post a link you can follow.</h2>
              <ul className="mt-6 space-y-3 text-sm leading-6">
                {[
                  "See how many people tap each link you share.",
                  "Put your order, booking, and menu links on one page for your bio.",
                  "Find out which post, link, or email led to a sale.",
                  "Try it yourself with a pretend order in the demo.",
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

        <section className="bg-[var(--paper-2)] py-20">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="serif text-4xl">{signupsOpen() ? "Open the sample, or start your own calendar." : "Open the sample, or save your place."}</h2>
              <p className="mt-3 max-w-xl text-[var(--muted)]">Demo mode, nothing is actually posted. {signupsOpen() ? "A new business gets its own workspace after signup." : "Join the waitlist and we'll email you when sign-ups open."}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/signup" magnetic>{startLabel()}</Button>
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
