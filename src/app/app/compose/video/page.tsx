import Link from "next/link";
import { Card } from "@/components/ui";
import { ComposeForm } from "@/components/compose-form";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { loadBestTimes } from "@/lib/post-results";
import { SAMPLE_LIBRARY } from "@/lib/sample-library";
import { limitsFor } from "@/lib/plan-guard";

export default async function VideoComposePage() {
  const ctx = await requireBusiness();
  const best = await loadBestTimes(ctx.business.id, ctx.business.timezone);
  const accounts = await sql<{ platform: string }>(
    "select platform from social_accounts where business_id = $1 and status = 'connected'",
    [ctx.business.id],
  );
  return (
    <div className="max-w-3xl space-y-4">
      <p className="text-sm"><Link href="/app/compose" className="text-[var(--pine)] underline">Back to compose</Link></p>
      <h1 className="serif text-4xl">Compose video</h1>
      <p className="text-[var(--muted)]">Choose a sample reel, set a cover and trim, then preview it as a Reel, TikTok, or Short.</p>
      <Card>
        <ComposeForm
          connected={accounts.map((row) => row.platform)}
          samples={SAMPLE_LIBRARY.filter((item) => item.kind === "video" || item.id === "coffee" || item.id === "cafe")}
          demo={ctx.demo}
          cloudLocked={!limitsFor(ctx).cloudImports}
          best={best}
          timeZone={ctx.business.timezone}
          video
        />
      </Card>
    </div>
  );
}
