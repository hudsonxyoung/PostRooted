import Link from "next/link";
import { TrackingSetup } from "@/components/tracking-setup";
import { Card } from "@/components/ui";
import { BioForm, LinkForm } from "@/components/link-form";
import { appPublicUrl } from "@/lib/public-url";
import { requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { formatNumber } from "@/lib/queries";
import { limitsFor } from "@/lib/plan-guard";
import { PlanLock } from "@/components/plan-lock";

export default async function LinksPage() {
  const ctx = await requireBusiness();
  const links = await sql<{
    id: string;
    code: string;
    label: string;
    destination_url: string;
    source: string;
    clicks: number;
    conversions: number;
  }>(
    `select l.id, l.code, l.label, l.destination_url, l.source,
            (select count(*)::int from link_clicks c where c.link_id = l.id) as clicks,
            (select count(*)::int from conversions v where v.link_id = l.id) as conversions
     from short_links l
     where l.business_id = $1
     order by l.created_at desc`,
    [ctx.business.id],
  );
  const bio = await sqlOne<{ headline: string; bio: string }>(
    "select headline, bio from bio_pages where business_id = $1",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Links and bio</h1>
        <p className="mt-1 text-[var(--muted)]">
          {limitsFor(ctx).bio ? (
            <>Bio page: <Link className="underline" href={`/b/${ctx.business.slug}`}>/b/{ctx.business.slug}</Link></>
          ) : (
            "Tracked links are included. The bio page starts on Growth."
          )}
        </p>
      </div>
      <TrackingSetup origin={appPublicUrl() || ""} conversionKey={ctx.business.conversion_key} />
      <p className="text-sm">
        Want to see it work first? Try the sample goal page: <Link className="underline" href="/demo/shop">/demo/shop</Link>
      </p>
      <Card>
        <h2 className="serif text-2xl">Performance</h2>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {links.map((link) => (
            <li key={link.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{link.label}</p>
                <p className="text-xs text-[var(--muted)]">/l/{link.code} · {link.source} · {link.destination_url}</p>
              </div>
              <p className="text-[var(--muted)]">{formatNumber(link.clicks)} clicks · {formatNumber(link.conversions)} conversions</p>
            </li>
          ))}
        </ul>
      </Card>
      {limitsFor(ctx).bio ? (
        <Card>
          <h2 className="serif text-2xl">Link-in-bio page</h2>
          <div className="mt-4">
            <BioForm headline={bio?.headline ?? ctx.business.name} bio={bio?.bio ?? ""} />
          </div>
        </Card>
      ) : (
        <PlanLock feature="The bio page" plan={limitsFor(ctx).label} />
      )}
      {false && ctx.demo ? null : (
        <Card>
          <h2 className="serif text-2xl">Conversion snippet</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Fire this from the site after a purchase or form submit. Pass the click id PostRooted adds to the destination as <code>pr_click</code>. Older tracking links keep working.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-2xl bg-[var(--paper)] p-4 text-xs">{`fetch("/api/conversions", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    key: "${ctx.business.conversion_key}",
    goal: "order",
    clickId: new URLSearchParams(location.search).get("pr_click") || new URLSearchParams(location.search).get("sprout_click"),
    valueCents: 1450
  })
})`}</pre>
          <p className="mt-3 text-sm">
            Or try the sample goal page: <Link className="underline" href="/demo/shop">/demo/shop</Link>
          </p>
        </Card>
      )}
    </div>
  );
}
