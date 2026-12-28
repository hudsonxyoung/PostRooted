import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { PLAN_LIMITS } from "@/lib/platforms";

const ROWS = [
  ["Connected accounts", "3", "6", "6"],
  ["Scheduling calendar", "Yes", "Yes", "Yes"],
  ["Weekly reports", "Yes", "Yes", "Yes"],
  ["Tracked links and bio page", "—", "Yes", "Yes"],
  ["Click-to-conversion funnel", "—", "Yes", "Yes"],
  ["Shareable client reports", "—", "—", "Yes"],
  ["Extra team seats", "—", "—", "Yes"],
  ["Campaign emails / month", PLAN_LIMITS.starter.emails.toLocaleString(), PLAN_LIMITS.growth.emails.toLocaleString(), PLAN_LIMITS.pro.emails.toLocaleString()],
];

const FAQ = [
  ["Are these prices final?", "No. Starter, Growth, and Pro are placeholder monthly prices until billing is configured."],
  ["Can I try it without an account?", "Yes. Open Demo starts a read-only Harbor & Pine sample workspace."],
  ["What happens without Stripe keys?", "Choosing a plan activates it immediately so the rest of the product can be tried."],
  ["Do live social networks work yet?", "Publishing stays in sample-data mode until each platform’s developer app is approved and its keys are added."],
];

export default function PricingPage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--pine)]">Pricing</p>
        <h1 className="serif mt-3 text-5xl">Compare the monthly plans.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">Prices are monthly placeholders from the current plan config. There is no annual price in that config yet.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <img src="/samples/bakery.jpg" alt="Bakery example" loading="lazy" className="h-28 w-full rounded-2xl object-cover" />
          <img src="/samples/restaurant.jpg" alt="Restaurant example" loading="lazy" className="h-28 w-full rounded-2xl object-cover" />
          <img src="/samples/salon.jpg" alt="Salon example" loading="lazy" className="h-28 w-full rounded-2xl object-cover" />
          <img src="/samples/garden.jpg" alt="Garden services example" loading="lazy" className="h-28 w-full rounded-2xl object-cover" />
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {Object.entries(PLAN_LIMITS).map(([id, plan]) => (
            <article key={id} className="rounded-3xl border border-[var(--line)] bg-[var(--card)] p-6">
              <h2 className="text-sm text-[var(--muted)]">{plan.label}</h2>
              <p className="serif mt-2 text-4xl">${plan.price}<span className="text-base text-[var(--muted)]">/mo</span></p>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
              <div className="mt-5"><Button href="/signup">Start free</Button></div>
            </article>
          ))}
        </div>
        <div className="mt-12 overflow-x-auto rounded-3xl border border-[var(--line)] bg-[var(--card)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Plan feature comparison</caption>
            <thead>
              <tr className="border-b border-[var(--line)]">
                <th className="px-4 py-3 font-medium">Feature</th>
                <th className="px-4 py-3 font-medium">Starter</th>
                <th className="px-4 py-3 font-medium">Growth</th>
                <th className="px-4 py-3 font-medium">Pro</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row[0]} className="border-b border-[var(--line)] last:border-0">
                  {row.map((cell, index) => <td key={`${row[0]}-${index}`} className="px-4 py-3">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="mt-12">
          <h2 className="serif text-3xl">FAQ</h2>
          <dl className="mt-6 space-y-5">
            {FAQ.map(([question, answer]) => (
              <div key={question}>
                <dt className="font-medium">{question}</dt>
                <dd className="mt-1 text-sm leading-6 text-[var(--muted)]">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
      <HelpChat />
    </div>
  );
}
