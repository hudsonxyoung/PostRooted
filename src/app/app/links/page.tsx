import { CopyLink } from "@/components/copy-link";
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

function destination(url: string): string {
  if (url.startsWith("/")) return "the sample order page";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "your website";
  }
}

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
            <><Link className="!underline" href={`/b/${ctx.business.slug}`}>View your bio page</Link> · <CopyLink path={`/b/${ctx.business.slug}`} /></>
          ) : (
            "Tracked links are included. The bio page starts on Growth."
          )}
        </p>
      </div>
      <TrackingSetup origin={appPublicUrl() || ""} conversionKey={ctx.business.conversion_key} />
      <p className="text-sm">
        Want to see it work first? <Link className="!underline" href="/demo/shop">Try the sample order page</Link>
      </p>
      <Card>
        <h2 className="serif text-2xl">Performance</h2>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {links.map((link) => (
            <li key={link.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{link.label}</p>
                <p className="text-xs text-[var(--muted)]">{link.source === "bio" ? "From your bio page" : "From a post"} · Goes to {destination(link.destination_url)} · <CopyLink path={`/l/${link.code}`} /></p>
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
          <details>
          <summary className="serif cursor-pointer text-2xl">Conversion snippet</summary>
          <p className="mt-2 text-sm text-[var(--muted)]">
            For whoever looks after your website. Run this after a purchase or form, and PostRooted matches it to the link the visitor tapped.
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
            <Link className="!underline" href="/demo/shop">Or try the sample order page</Link>
          </p>
          </details>
        </Card>
      )}
    </div>
  );
}
