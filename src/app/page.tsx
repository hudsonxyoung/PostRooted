import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { Button, Mark } from "@/components/ui";
import { ready } from "@/lib/db";
import { businessTotals, formatNumber, funnel } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ready();
  const totals = await businessTotals("biz_harbor", 7);
  const pipe = await funnel("biz_harbor", 7);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Mark />
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-[var(--muted)]">Sign in</Link>
          <Button href="/signup">Start a plan</Button>
        </div>
      </header>

      <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm uppercase tracking-[0.18em] text-[var(--pine)]">For shops, studios, and local teams</p>
          <h1 className="serif mt-4 max-w-xl text-5xl leading-[1.05] tracking-tight sm:text-6xl">
            Schedule the post. See what the click became.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-[var(--muted)]">
            PostRooted keeps Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X on one calendar, then follows each link through to a conversion.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/signup">Create your business</Button>
            <form action="/api/auth/demo" method="post">
              <button type="submit" className="inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--paper)]">
                Open the Harbor & Pine demo
              </button>
            </form>
          </div>
        </div>
        <div className="rounded-[2rem] border border-[var(--line)] bg-[var(--card)] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Last 7 days at Harbor & Pine</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              ["Impressions", formatNumber(totals.impressions)],
              ["Link clicks", formatNumber(pipe.clicks)],
              ["Conversions", formatNumber(pipe.conversions)],
              ["Interactions", formatNumber(totals.interactions)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[var(--paper)] p-4">
                <p className="text-xs text-[var(--muted)]">{label}</p>
                <p className="serif mt-1 text-2xl">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-[var(--pine)] p-4 text-white">
            <p className="text-sm text-white/80">On the calendar</p>
            <p className="serif mt-1 text-xl">Holiday hours, cupping class, and the next roast</p>
            <p className="mt-2 text-sm text-white/80">Sample posts publish on schedule in demo mode</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
