import Link from "next/link";
import { Card } from "@/components/ui";
import { ComposeForm } from "@/components/compose-form";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { loadBestTimes } from "@/lib/post-results";
import { SAMPLE_LIBRARY } from "@/lib/sample-library";
import { limitsFor } from "@/lib/plan-guard";

export default async function ComposePage({ searchParams }: { searchParams: Promise<{ hour?: string }> }) {
  const ctx = await requireBusiness();
  const { hour } = await searchParams;
  const startHour = typeof hour === "string" && /^([01]?\d|2[0-3])$/.test(hour) ? Number(hour) : null;
  const best = await loadBestTimes(ctx.business.id, ctx.business.timezone);
  const accounts = await sql<{ platform: string }>(
    "select platform from social_accounts where business_id = $1 and status = 'connected'",
    [ctx.business.id],
  );
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="serif text-4xl">Compose</h1>
          <p className="text-[var(--muted)]">Pick a photo, carousel, video, or text post, then preview each platform before you schedule it.</p>
        </div>
        <Link href="/app/compose/video" className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm">Compose video</Link>
      </div>
      <Card>
        <ComposeForm connected={accounts.map((row) => row.platform)} samples={SAMPLE_LIBRARY.filter((item) => item.kind === "image")} demo={ctx.demo} cloudLocked={!limitsFor(ctx).cloudImports} best={best} timeZone={ctx.business.timezone} startHour={startHour} />
      </Card>
    </div>
  );
}
