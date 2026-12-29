import { Card } from "@/components/ui";
import { MediaLibrary } from "@/components/media-library";
import { requireBusiness } from "@/lib/auth";
import { limitsFor } from "@/lib/plan-guard";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const ctx = await requireBusiness();
  const { notice } = await searchParams;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="serif text-4xl">Media</h1>
        <p className="mt-1 text-[var(--muted)]">Import photos and videos from Google Photos, Google Drive, Dropbox, or this device, then use them in Compose.</p>
        {notice ? <p className="mt-3 text-sm text-[var(--clay)]">{notice}</p> : null}
      </div>
      <Card>
        <MediaLibrary demo={ctx.demo} cloudLocked={!limitsFor(ctx).cloudImports} />
      </Card>
    </div>
  );
}
