import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card, Mark, Stat } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { KIND_LABEL } from "@/lib/customer-state";
import { loadOwnerDashboard, type Customer } from "@/lib/owner-dashboard";
import { formatNumber } from "@/lib/queries";
import { NOINDEX } from "@/lib/seo";
import { isSiteOwner } from "@/lib/site-owner";

export const metadata: Metadata = { title: "Your customers", ...NOINDEX };

const dollars = (amount: number) => `$${formatNumber(amount)}`;

function day(value: string | Date): string {
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}

export default async function OwnerPage() {
  if (!(await isSiteOwner())) {
    if (await currentUser()) notFound();
    redirect("/login");
  }
  const { customers, questions, waitlist, revenue, paying, newThisWeek, atRisk } = await loadOwnerDashboard();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Mark />
        <Link href="/app" className="text-sm text-[var(--pine)] underline">Your workspace</Link>
      </div>
      <div>
        <h1 className="serif text-4xl">Your customers</h1>
        <p className="mt-1 text-[var(--muted)]">Only you can see this page. The sample shop and your own workspace are not counted.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Monthly revenue" value={dollars(revenue.current)} hint={revenue.late ? `${dollars(revenue.late)} more is stuck on failed payments` : "At plan prices, before promo codes"} />
        <Stat label="Paying customers" value={formatNumber(paying)} />
        <Stat label="New this week" value={formatNumber(newThisWeek)} />
        <Stat label="Waitlist" value={formatNumber(waitlist)} />
      </div>
      <p className="text-sm text-[var(--muted)]">
        {revenue.late ? "Revenue uses plan prices, before promo codes. " : ""}Stripe has the exact amounts. <Link href="/waitlist" className="text-[var(--pine)] underline">See the waitlist</Link>
      </p>

      {atRisk.length ? (
        <section aria-labelledby="at-risk" className="rounded-3xl border border-[var(--clay)] bg-[var(--card)] p-5">
          <h2 id="at-risk" className="serif text-2xl">Customers you could lose</h2>
          <ul className="mt-3 divide-y divide-[var(--line)]">
            {atRisk.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-[var(--muted)]">{riskText(row)}</p>
                </div>
                <Email address={row.email} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Card>
        <h2 className="serif text-2xl">Questions for you</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Ashlyn passed these on in the last 30 days because they may involve money or private information.</p>
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {questions.length === 0 ? <li className="py-3 text-sm text-[var(--muted)]">No questions.</li> : null}
          {questions.map((row) => (
            <li key={row.id} className="py-3 text-sm">
              <p className="break-words">{row.question}</p>
              <p className="mt-1 text-[var(--muted)]">
                {day(row.created_at)} · {row.reply_email ? <><Email address={row.reply_email} />{row.reply_verified ? "" : " (not verified, so check who they are first)"}</> : "No email left"}
              </p>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="serif text-2xl">All customers</h2>
        {customers.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Nobody has signed up yet. New businesses will show here.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs text-[var(--muted)]">
                <tr>{["Business", "Plan", "Status", "Joined", "Accounts", "Last post"].map((heading) => <th key={heading} scope="col" className="pb-2 pr-4 font-medium">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {customers.map((row) => (
                  <tr key={row.id} className="border-t border-[var(--line)] align-top">
                    <td className="max-w-xs py-3 pr-4"><p className="truncate font-medium">{row.name}</p><Email address={row.email} /></td>
                    <td className="py-3 pr-4">{row.planLabel}{row.price ? <span className="text-[var(--muted)]"> {dollars(row.price)}</span> : null}</td>
                    <td className={`py-3 pr-4 ${row.kind === "late" || row.kind === "leaving" ? "text-[var(--clay)]" : ""}`}>{KIND_LABEL[row.kind]}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">{day(row.created_at)}</td>
                    <td className="py-3 pr-4">{row.accounts}</td>
                    <td className="py-3 whitespace-nowrap">{row.last_post ? day(row.last_post) : "Never"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  );
}

function riskText(row: Customer): string {
  if (row.kind === "leaving") return `Canceled. Their ${row.planLabel} plan ends ${row.plan_ends_at ? day(row.plan_ends_at) : "soon"}.`;
  if (!row.accessEnds) return "Their last payment failed.";
  const over = row.accessEnds.getTime() <= Date.now();
  return `Their ${row.planLabel} payment failed. Access ${over ? "stopped" : "stops"} ${day(row.accessEnds)}.`;
}

function Email({ address }: { address: string | null }) {
  return address ? <a href={`mailto:${address}`} className="break-all text-[var(--pine)] underline">{address}</a> : null;
}
