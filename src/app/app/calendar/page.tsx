import { BestTimesPanel } from "@/components/best-times";
import { CalendarBoard, type CalendarPost } from "@/components/calendar-board";
import { HelpChat } from "@/components/help-chat";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { loadBestTimes } from "@/lib/post-results";
import { limitsFor } from "@/lib/plan-guard";

export default async function CalendarPage() {
  const ctx = await requireBusiness();
  const rows = await sql<{
    id: string;
    caption: string;
    status: string;
    scheduled_at: string | null;
    media_id: string | null;
    media_kind: string;
    platforms: string;
  }>(
    `select p.id, p.caption, p.status, p.scheduled_at, p.media_id, p.media_kind,
            coalesce(string_agg(t.platform, ','), '') as platforms
     from posts p
     left join post_targets t on t.post_id = p.id
     where p.business_id = $1
     group by p.id
     order by coalesce(p.scheduled_at, p.created_at) desc`,
    [ctx.business.id],
  );
  const best = await loadBestTimes(ctx.business.id, ctx.business.timezone);
  const approver = limitsFor(ctx).approvals && (ctx.role === "owner" || ctx.role === "admin");
  const posts: CalendarPost[] = rows.map((row) => ({
    id: row.id,
    caption: row.caption,
    awaitingApproval: row.status === "pending_approval",
    canApprove: approver && row.status === "pending_approval",
    scheduledAt: row.scheduled_at,
    mediaId: row.media_id,
    mediaKind: row.media_kind,
    platforms: row.platforms.split(",").filter(Boolean),
  }));

  return (
    <div id="ashlyn">
      <BestTimesPanel best={best} />
      <CalendarBoard posts={posts} timeZone={ctx.business.timezone} initialNow={new Date().toISOString()} />
      <HelpChat />
    </div>
  );
}
