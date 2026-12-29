import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { DemoButton, MarketingHeader } from "@/components/marketing-header";
import { AnalyticsPreview, LinksPreview, ReportsPreview } from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { loadMarketingSample } from "@/lib/marketing";
import { PLAN_LIMITS, PLATFORM_META, PLATFORMS, type PlatformId } from "@/lib/platforms";
import { formatNumber, formatWhen } from "@/lib/queries";

export const dynamic = "force-dynamic";

const POST_PHOTOS = ["coffee", "pastry", "cafe", "bakery"];

const BUSINESSES = [
  ["coffee", "Coffee shops", "Post the new roast before the morning rush."],
  ["bakery", "Bakeries", "Show what came out of the oven today."],
  ["salon", "Salons", "Fill the open chair on a slow afternoon."],
  ["restaurant", "Restaurants", "Get the weekend special in front of regulars."],
];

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

export default async function HomePage() {
  const sample = await loadMarketingSample();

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

            <figure className="mt-12 rounded-3xl bg-[var(--card)] p-4 text-left text-[var(--ink)] shadow-2xl sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="serif text-xl">Harbor &amp; Pine Coffee</p>
                <p className="text-sm text-[var(--muted)]">
                  {formatNumber(sample.pipe.clicks)} link clicks and {formatNumber(sample.pipe.conversions)} conversions in the last 30 days
                </p>
              </div>
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {sample.queue.slice(0, 3).map((post, index) => (
                  <li key={post.caption} className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
                    <img src={`/samples/${POST_PHOTOS[index % POST_PHOTOS.length]}.jpg`} alt="" className="h-28 w-full object-cover sm:h-40" />
                    <div className="p-3">
                      <p className="text-xs font-bold text-[var(--pine)]">{formatWhen(post.scheduled_at)}</p>
                      <p className="mt-1 line-clamp-2 text-sm">{post.caption}</p>
                      <p className="mt-2 text-xs text-[var(--muted)]">
                        {post.platforms.split(",").filter(Boolean).map((id) => PLATFORM_META[id as PlatformId]?.name ?? id).join(", ")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <figcaption className="mt-3 text-xs text-[var(--muted)]">Sample data from our demo workspace.</figcaption>
            </figure>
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
          <h2 className={`${heading} max-w-xl`}>Made for people who run the shop and the social accounts</h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {BUSINESSES.map(([photo, name, line]) => (
              <li key={name}>
                <img src={`/samples/${photo}.jpg`} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-2xl object-cover" />
                <h3 className="serif mt-3 text-lg">{name}</h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-[var(--paper-2)]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 py-20 lg:grid-cols-2`}>
            <div>
              <h2 className={heading}>Follow a click all the way to a sale</h2>
              <p className="mt-4 max-w-lg leading-7">Put tracked links in your posts and bio page, then see which ones led to an order or a booking.</p>
              <Link href="/features/links" className="mt-5 inline-block font-bold text-[var(--pine)] underline underline-offset-4">How links work</Link>
            </div>
            <LinksPreview sample={sample} />
          </div>
        </section>

        <section className="bg-[var(--card)]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 py-20 lg:grid-cols-2`}>
            <div className="lg:order-2">
              <h2 className={heading}>Know what worked this week</h2>
              <p className="mt-4 max-w-lg leading-7">Followers, clicks, and your top posts sit side by side, so planning next week takes less guessing.</p>
              <Link href="/features/analytics" className="mt-5 inline-block font-bold text-[var(--pine)] underline underline-offset-4">See analytics</Link>
            </div>
            <div className="space-y-4">
              <AnalyticsPreview sample={sample} />
              <ReportsPreview sample={sample} />
            </div>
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
            <p className="max-w-lg text-white/90">The demo is a sample coffee shop. Nothing in it is actually posted.</p>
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
