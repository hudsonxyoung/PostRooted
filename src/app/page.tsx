import Link from "next/link";
import { CalendarDemo } from "@/components/calendar-demo";
import { HelpChat } from "@/components/help-chat";
import { DemoButton, MarketingHeader } from "@/components/marketing-header";
import { HeroVisual, LinksExample, ResultsExample } from "@/components/home-demo";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { PLAN_LIMITS, PLATFORM_META, PLATFORMS } from "@/lib/platforms";

const EXTRAS = [
  ["/features/email", "Email campaigns", "Send to the list that opted in, and see opens and clicks."],
  ["/features/reports", "Reports", "Share the week as a page, a CSV, or a PDF."],
  ["/features/team", "Team", "Invite teammates. Each business only sees its own work."],
];

const heading = "serif text-3xl leading-tight sm:text-4xl";
const wrap = "mx-auto max-w-6xl px-6";

function StartButton() {
  return (
    <Link href="/signup" className="inline-flex items-center justify-center rounded-full bg-[var(--gold)] px-5 py-2 text-sm font-bold text-[var(--ink)] hover:brightness-105">
      Start free
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main>
        <section className="bg-[var(--pine)] text-white">
          <div className={`${wrap} pb-12 pt-14 text-center sm:pt-20`}>
            <h1 className="serif mx-auto max-w-3xl text-4xl leading-[1.08] sm:text-6xl">
              Schedule the post. See what the click became.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-white/90">
              One calendar for your shop&apos;s social accounts, with links that show which posts brought people in.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <StartButton />
              <DemoButton />
            </div>

            <HeroVisual />
          </div>
        </section>

        <section className="border-b border-[var(--line)] bg-[var(--card)]" aria-label="Supported platforms">
          <div className={`${wrap} flex flex-wrap justify-center gap-x-8 gap-y-2 py-5 font-bold text-[var(--muted)]`}>
            {PLATFORMS.map((platform) => (
              <span key={platform}>{PLATFORM_META[platform].name}</span>
            ))}
          </div>
        </section>

        <section className={`${wrap} py-20`}>
          <h2 className={heading}>One calendar for every account you post to</h2>
          <p className="mt-4 max-w-xl leading-7">Write a post once, pick where it goes, and see your whole week at a glance.</p>
          <CalendarDemo />
        </section>

        <section className="bg-[var(--paper-2)]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 py-20 lg:grid-cols-2`}>
            <div>
              <h2 className={heading}>Follow a click all the way to a sale</h2>
              <p className="mt-4 max-w-lg leading-7">Put tracked links in your posts and bio page, then see which ones led to an order or a booking.</p>
              <Link href="/features/links" className="mt-5 inline-block font-bold text-[var(--pine)] underline underline-offset-4">How links work</Link>
            </div>
            <LinksExample />
          </div>
        </section>

        <section className="bg-[var(--card)]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 py-20 lg:grid-cols-2`}>
            <div className="lg:order-2">
              <h2 className={heading}>Know what worked this week</h2>
              <p className="mt-4 max-w-lg leading-7">Followers, clicks, and your top posts sit side by side, so planning next week takes less guessing.</p>
              <Link href="/features/analytics" className="mt-5 inline-block font-bold text-[var(--pine)] underline underline-offset-4">See analytics</Link>
            </div>
            <ResultsExample />
          </div>
        </section>

        <section className={`${wrap} py-16`}>
          <h2 className={heading}>Also included</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {EXTRAS.map(([href, title, body]) => (
              <li key={href} className="border-t-4 border-[var(--pine)] pt-4">
                <h3 className="serif text-xl"><Link href={href} className="hover:underline">{title}</Link></h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${wrap} pb-20`} id="pricing">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={heading}>Simple monthly plans</h2>
            <Link href="/pricing" className="font-bold text-[var(--pine)] underline underline-offset-4">Compare plans</Link>
          </div>
          <div className="mt-8 grid divide-y divide-[var(--line)] rounded-3xl border border-[var(--line)] bg-[var(--card)] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {Object.entries(PLAN_LIMITS).map(([id, plan]) => (
              <article key={id} className="flex flex-col p-7">
                <h3 className="serif text-xl">{plan.label}</h3>
                <p className="serif mt-3 text-4xl">${plan.price}<span className="text-base font-normal text-[var(--muted)]"> a month</span></p>
                <p className="mb-6 mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
                <div className="mt-auto"><Button href="/signup">Start free</Button></div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[var(--pine)] text-white">
          <div className={`${wrap} flex flex-col items-center gap-6 py-16 text-center`}>
            <h2 className={heading}>Have a look around before you sign up</h2>
            <p className="max-w-lg text-white/90">The demo uses sample data. Nothing in it is actually posted.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <StartButton />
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
