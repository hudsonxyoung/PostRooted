import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, Mark } from "@/components/ui";
import { NOINDEX } from "@/lib/seo";
import { isSiteOwner } from "@/lib/site-owner";
import { waitlistEntries } from "@/lib/waitlist";

export const metadata: Metadata = { title: "PostRooted waitlist", ...NOINDEX };

export default async function WaitlistPage() {
  if (!(await isSiteOwner())) redirect("/signup");
  const rows = await waitlistEntries();
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Mark />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="serif text-4xl">Waitlist</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{rows.length === 1 ? "1 business is" : `${rows.length} businesses are`} waiting. Only you can see this page.</p>
        </div>
        {rows.length ? <a href="/api/waitlist/csv" className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium">Download as a spreadsheet</a> : null}
      </div>
      <Card className="mt-6" corners="rounded-lg">
        {rows.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <span className="min-w-0 break-words"><span className="font-medium">{row.business}</span><br /><span className="break-all text-[var(--muted)]">{row.email}</span></span>
                <span className="text-[var(--muted)]">{new Date(row.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">Nobody has joined yet. You will get an email when someone does.</p>
        )}
      </Card>
    </main>
  );
}
