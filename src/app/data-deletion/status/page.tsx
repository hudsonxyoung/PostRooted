import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";
import { ready, sqlOne } from "@/lib/db";
import { NOINDEX } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PostRooted data deletion status",
  ...NOINDEX,
};

export const dynamic = "force-dynamic";

export default async function DataDeletionStatusPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  await ready();
  const { code } = await searchParams;
  const row = code
    ? await sqlOne<{ status: string; completed_at: string | null }>(
        "select status, completed_at from data_deletion_requests where confirmation_code = $1",
        [code],
      )
    : null;
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Data deletion status</h1>
      {row ? (
        <p className="mt-4 text-[var(--muted)]">
          Request {code} is {row.status}
          {row.completed_at ? ` as of ${new Date(row.completed_at).toISOString()}` : ""}. Connected Meta tokens for that user were removed from PostRooted.
        </p>
      ) : (
        <p className="mt-4 text-[var(--muted)]">No deletion request matches that confirmation code.</p>
      )}
      <SiteFooter />
    </main>
  );
}
