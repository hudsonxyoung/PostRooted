import { HelpChat } from "@/components/help-chat";
import { MarketingHeader } from "@/components/marketing-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui";
import { PLAN_MATRIX } from "@/lib/plan-matrix";
import { PLAN_LIMITS } from "@/lib/platforms";
import { startLabel } from "@/lib/signups";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/pricing",
  "PostRooted Pricing | Starter, Growth, and Pro Plans",
  "Compare PostRooted Starter, Growth, and Pro monthly plans for social scheduling, analytics, links, and email campaigns.",
);

const FAQ = [
  ["Are these prices final?", `The monthly prices are $${PLAN_LIMITS.starter.price}, $${PLAN_LIMITS.growth.price}, and $${PLAN_LIMITS.pro.price}. They remain placeholders until Stripe prices are configured.`],
  ["Can I try it without an account?", "Yes. Open Demo starts a Harbor & Pine sample workspace on the Pro plan so every feature is visible."],
  ["What happens without Stripe keys?", "Billing is not available yet. A paid plan is granted only after Stripe confirms the subscription. The demo workspace keeps its own Pro access."],
  ["Do live social networks work yet?", "Publishing stays in sample-data mode until each platform’s developer app is approved and its keys are added."],
];

export default function PricingPage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm text-[var(--pine)]">Pricing</p>
        <h1 className="serif mt-3 text-5xl">Compare the monthly plans.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--muted)]">Starter, Growth, and Pro keep the current monthly prices. Growth is the most popular plan for a shop that wants links, conversions, and cloud imports. Ashlyn gives AI answers on every plan.</p>
        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {(["starter", "growth", "pro"] as const).map((id) => {
            const plan = PLAN_LIMITS[id];
            return (
              <article key={id} className={`rounded-xl border bg-[var(--card)] p-6 ${id === "growth" ? "border-[var(--pine)] ring-2 ring-[var(--pine)]" : "border-[var(--line)]"}`}>
                {id === "growth" ? <p className="text-xs text-[var(--pine)]">Most popular</p> : <p className="text-xs text-[var(--muted)]">{plan.label}</p>}
                <h2 className="mt-2 text-sm text-[var(--muted)]">{plan.label}</h2>
                <p className="serif mt-2 text-4xl">${plan.price}<span className="text-base text-[var(--muted)]">/mo</span></p>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{plan.blurb}</p>
                <div className="mt-5"><Button href="/signup" magnetic>{startLabel()}</Button></div>
              </article>
            );
          })}
        </div>
        <div className="mt-12 overflow-x-auto rounded-3xl border border-[var(--line)] bg-[var(--card)]">
          <table className="w-full min-w-[720px] text-left text-sm">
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
              {PLAN_MATRIX.map((row) => (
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
