import Link from "next/link";
import { ConversionForms } from "@/components/conversion-forms";
import { MiniSpark } from "@/components/mini-spark";
import { Card, Stat } from "@/components/ui";
import { rangeDays } from "@/lib/account-analytics";
import { requireBusiness } from "@/lib/auth";
import { conversionBreakdown } from "@/lib/conversion-analytics";
import { sql } from "@/lib/db";
import { appPublicUrl } from "@/lib/public-url";
import { formatMoney, formatNumber, formatPct, funnel } from "@/lib/queries";
import { limitsFor } from "@/lib/plan-guard";
import { PlanLock } from "@/components/plan-lock";

function Breakdown({ title, rows }: { title: string; rows: { label: string; n: number; value: number }[] }) {
  return (
    <Card>
      <h2 className="serif text-2xl">{title}</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {rows.length === 0 ? <li className="text-[var(--muted)]">No conversions in this range.</li> : null}
        {rows.map((row) => (
          <li key={row.label} className="flex justify-between gap-3">
            <span className="truncate">{row.label}</span>
            <span className="shrink-0 text-[var(--muted)]">{formatNumber(row.n)} · {formatMoney(row.value)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default async function ConversionsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const ctx = await requireBusiness();
  const limits = limitsFor(ctx);
  const days = rangeDays((await searchParams).range, limits.analyticsDays);
  const pipe = await funnel(ctx.business.id, days);
  const breakdown = await conversionBreakdown(ctx.business.id, days);
  const goals = await sql<{ id: string; name: string; kind: string; value_cents: number }>(
    "select id, name, kind, value_cents from conversion_goals where business_id = $1 order by name",
    [ctx.business.id],
  );
  const links = await sql<{ id: string; label: string }>("select id, label from short_links where business_id = $1 order by label", [ctx.business.id]);
  const campaigns = await sql<{ id: string; name: string }>("select id, name from email_campaigns where business_id = $1 order by name", [ctx.business.id]);
  const origin = appPublicUrl() || "";
  const rate = pipe.clicks ? breakdown.totals.n / pipe.clicks : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Conversions</h1>
        <p className="mt-1 text-[var(--muted)]">Goals, attributed value, and the path from impression to conversion.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {[7, 30, 90, 365, 3650].filter((value) => limits.analyticsDays == null || value <= limits.analyticsDays).map((value) => (
            <Link key={value} href={`/app/conversions?range=${value}`} className={`rounded-full px-3 py-1 ${days === value ? "bg-[var(--pine)] text-white" : "border border-[var(--line)]"}`}>
              {value === 3650 ? "All history" : value === 365 ? "Last year" : `Last ${value} days`}
            </Link>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Conversions" value={formatNumber(breakdown.totals.n)} />
        <Stat label="Conversion rate" value={formatPct(rate)} hint="Conversions divided by link clicks" />
        <Stat label="Value" value={formatMoney(breakdown.totals.value)} />
        <Stat label="Link clicks" value={formatNumber(pipe.clicks)} />
      </div>
      <Card>
        <h2 className="serif text-2xl">Funnel</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {[
            ["Impressions", pipe.impressions, "100%"],
            ["Link clicks", pipe.clicks, formatPct(pipe.clickRate)],
            ["Conversions", breakdown.totals.n, formatPct(rate)],
          ].map(([label, value, share]) => (
            <div key={String(label)} className="rounded-2xl bg-[var(--paper)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</p>
              <p className="serif mt-1 text-3xl">{formatNumber(Number(value))}</p>
              <p className="text-sm text-[var(--muted)]">{share}</p>
            </div>
          ))}
        </div>
        <MiniSpark values={breakdown.daily.map((row) => row.n)} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown title="By goal" rows={breakdown.byGoal} />
        {limits.attribution !== "goal" ? <Breakdown title="By platform" rows={breakdown.byPlatform} /> : null}
        {limits.attribution !== "goal" ? <Breakdown title="By account" rows={breakdown.byAccount} /> : null}
        {limits.attribution !== "goal" ? <Breakdown title="By post" rows={breakdown.byPost} /> : null}
        {limits.attribution === "full" ? <Breakdown title="By email campaign" rows={breakdown.byCampaign} /> : null}
        {limits.attribution === "full" ? <Breakdown title="By link" rows={breakdown.byLink} /> : null}
        {limits.attribution !== "full" ? <PlanLock feature={limits.attribution === "goal" ? "Platform, account, and post attribution" : "Campaign and link attribution"} plan={limits.label} /> : null}
      </div>
      <Card>
        <h2 className="serif text-2xl">Goals</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {goals.map((goal) => (
            <li key={goal.id}>{goal.name} · {goal.kind} · {formatMoney(goal.value_cents)}</li>
          ))}
        </ul>
      </Card>
      <ConversionForms goals={goals} links={links} campaigns={campaigns} readOnly={false} />
      {false && ctx.demo ? null : (
        <Card>
          <h2 className="serif text-2xl">Pixel and webhook</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            After a purchase or form submit, send the click id from <code>pr_click</code>. Older links that still use <code>sprout_click</code> keep tracking. A server can post the same payload to the webhook.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-2xl bg-[var(--paper)] p-4 text-xs">{`fetch("${origin}/api/conversions", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    key: "${ctx.business.conversion_key}",
    goal: "purchase",
    clickId: new URLSearchParams(location.search).get("pr_click") || new URLSearchParams(location.search).get("sprout_click"),
    valueCents: 1450
  })
})`}</pre>
          <p className="mt-3 text-sm text-[var(--muted)]">Webhook: POST {origin || ""}/api/conversions with the same JSON body. Pixel image: GET {origin || ""}/api/conversions?key=…&goal=purchase&click=…</p>
        </Card>
      )}
    </div>
  );
}
