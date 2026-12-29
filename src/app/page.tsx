import Link from "next/link";
import { HelpChat } from "@/components/help-chat";
import { DemoButton, MarketingHeader } from "@/components/marketing-header";
import {
  AnalyticsPreview,
  CalendarPreview,
  LinksPreview,
  ProductPreview,
  ReportsPreview,
  TeamPreview,
} from "@/components/marketing-preview";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { loadMarketingSample } from "@/lib/marketing";
import { PLAN_LIMITS, PLATFORM_META, PLATFORMS } from "@/lib/platforms";
import { formatNumber } from "@/lib/queries";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    href: "/features/publishing",
    kicker: "Publishing",
    title: "One calendar for every account you post to.",
    body: "Queue a caption once, choose the platforms, and let the schedule send it. The Harbor & Pine sample queue already spans Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X.",
    preview: "calendar" as const,
  },
  {
    href: "/features/analytics",
    kicker: "Analytics",
    title: "See engagement and followers without leaving the week.",
    body: "Reach, views, saves, and follower counts sit next to the posts that produced them. Each connected account has its own summary, and conversions can be followed by link, post, and email campaign. The numbers below are the current Harbor & Pine sample, not a customer claim.",
    preview: "analytics" as const,
  },
  {
    href: "/features/links",
    kicker: "Links and bio",
    title: "Follow a click from the bio page to the conversion.",
    body: "Tracked links record the click, and the sample shop can record the order. The bio page at /b/harbor-pine is the same sample page the demo uses.",
    preview: "links" as const,
  },
  {
    href: "/features/reports",
    kicker: "Reports",
    title: "Send the week as a page, a CSV, or a PDF.",
    body: "The weekly report lists the top posts and the click-to-conversion totals. CSV and PDF exports use the same figures.",
    preview: "reports" as const,
  },
  {
    href: "/features/team",
    kicker: "Team",
    title: "Keep each business inside its own workspace.",
    body: "Owners and admins invite teammates. Members see that business only. The demo workspace is separate from real accounts, and demo posts are simulated.",
    preview: "team" as const,
  },
  {
    href: "/features/email",
    kicker: "Email campaigns",
    title: "Write once, then send to the list that opted in.",
    body: "Contacts, lists, and campaign results stay inside the workspace. Starter includes 2,000 campaign emails a month, Growth 15,000, and Pro 50,000.",
    preview: "email" as const,
  },
];

export default async function HomePage() {
  const sample = await loadMarketingSample();

  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-[1fr_1.05fr] lg:py-20">
          <div>
            <p className="text-sm uppercase tracking-[0.18em] text-[var(--pine)]">For shops, studios, and local teams</p>
            <h1 className="serif mt-4 max-w-xl text-5xl leading-[1.05] tracking-tight sm:text-6xl">
              Schedule the post. See what the click became.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-8 text-[var(--muted)]">
              PostRooted keeps Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X on one calendar, then follows each link through to a conversion.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/signup">Start free</Button>
              <DemoButton />
            </div>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <img src="/samples/coffee.jpg" alt="Latte art example" className="h-36 w-full rounded-3xl object-cover" />
              <img src="/samples/bakery.jpg" alt="Bakery case example" className="h-36 w-full rounded-3xl object-cover" />
              <img src="/samples/salon.jpg" alt="Salon example" className="h-36 w-full rounded-3xl object-cover" />
            </div>
            <ProductPreview sample={sample} />
          </div>
        </section>

        <section className="border-y border-[var(--line)] bg-[var(--card)]" aria-label="Supported platforms">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-6 py-6 text-sm text-[var(--muted)]">
            {PLATFORMS.map((platform) => (
              <span key={platform}>{PLATFORM_META[platform].name}</span>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-6 py-10 sm:grid-cols-3">
          {[
            ["6 platforms", "One calendar covers Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X."],
            ["Sample workspace", `Harbor & Pine currently shows ${formatNumber(sample.pipe.clicks)} tracked clicks in the demo data.`],
            ["Read-only demo", "Open Demo to look around without creating an account or changing a real business."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
              <h2 className="serif text-2xl">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </section>

        {FEATURES.map((feature, index) => (
          <section key={feature.href} className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 lg:grid-cols-2">
            <div className={index % 2 === 1 ? "lg:order-2" : ""}>
              <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">{feature.kicker}</p>
              <h2 className="serif mt-3 text-4xl leading-tight">{feature.title}</h2>
              <p className="mt-4 max-w-lg text-base leading-7 text-[var(--muted)]">{feature.body}</p>
              <Link href={feature.href} className="mt-5 inline-block text-sm text-[var(--pine)] underline">See more</Link>
            </div>
            <div className={index % 2 === 1 ? "lg:order-1" : ""}>
              {feature.preview === "calendar" ? <CalendarPreview sample={sample} /> : null}
              {feature.preview === "analytics" ? <AnalyticsPreview sample={sample} /> : null}
              {feature.preview === "links" ? <LinksPreview sample={sample} /> : null}
              {feature.preview === "reports" ? <ReportsPreview sample={sample} /> : null}
              {feature.preview === "team" ? <TeamPreview /> : null}
              {feature.preview === "calendar" ? <img src="/samples/cafe.jpg" alt="Coffee shop example post" loading="lazy" className="mt-4 h-40 w-full rounded-3xl object-cover" /> : null}
              {feature.preview === "analytics" ? <img src="/samples/restaurant.jpg" alt="Restaurant example" loading="lazy" className="mt-4 h-40 w-full rounded-3xl object-cover" /> : null}
              {feature.preview === "links" ? <img src="/samples/boutique.jpg" alt="Boutique example" loading="lazy" className="mt-4 h-40 w-full rounded-3xl object-cover" /> : null}
              {feature.preview === "email" ? (
                <div className="rounded-3xl border border-[var(--line)] bg-[var(--card)] p-6">
                  <p className="text-sm text-[var(--muted)]">Harbor & Pine sample</p>
                  <h3 className="serif mt-2 text-3xl">Holiday hours</h3>
                  <p className="mt-3 text-sm leading-6 text-[var(--muted)]">A campaign to the Regulars list, with delivery, opens, and clicks in the weekly report.</p>
                </div>
              ) : null}
            </div>
          </section>
        ))}

        <section className="mx-auto max-w-6xl px-6 py-16" id="pricing">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Pricing</p>
              <h2 className="serif mt-3 text-4xl">Starter, Growth, and Pro, with Growth as the most popular plan.</h2>
            </div>
            <Link href="/pricing" className="text-sm text-[var(--pine)] underline">See full pricing</Link>
            <p className="mt-2 text-sm text-[var(--muted)]">Ashlyn gives AI answers on every plan, including to visitors who have not signed up.</p>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            {Object.entries(PLAN_LIMITS).map(([id, plan]) => (
              <article key={id} className={`rounded-3xl border bg-[var(--card)] p-6 ${id === "growth" ? "border-[var(--pine)] ring-2 ring-[var(--pine)]" : "border-[var(--line)]"}`}>
                {id === "growth" ? <p className="text-xs uppercase tracking-[0.14em] text-[var(--pine)]">Most popular</p> : null}
                <h3 className="text-sm text-[var(--muted)]">{plan.label}</h3>
                <p className="serif mt-2 text-4xl">${plan.price}<span className="text-base text-[var(--muted)]">/mo</span></p>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
                <div className="mt-5"><Button href="/signup">Start free</Button></div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[var(--pine)] text-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-16 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="serif text-4xl">Open the sample, or start your own calendar.</h2>
              <p className="mt-3 max-w-xl text-white/80">Demo mode, nothing is actually posted. A new business gets its own workspace after signup.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/signup">Start free</Button>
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
