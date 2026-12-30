import { BestTimesPanel } from "@/components/best-times";
import { CalendarBoard, PostList, type CalendarPost } from "@/components/calendar-board";
import { HelpChat } from "@/components/help-chat";
import { requireBusiness } from "@/lib/auth";
import { calendarView, CALENDAR_VIEWS, inView } from "@/lib/calendar-views";
import { sql } from "@/lib/db";
import { loadBestTimes } from "@/lib/post-results";
import { limitsFor } from "@/lib/plan-guard";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const ctx = await requireBusiness();
  const show = calendarView((await searchParams).show);
  const rows = await sql<{
    id: string;
    caption: string;
    status: string;
    scheduled_at: string | null;
    media_id: string | null;
    media_kind: string;
    platforms: string;
    failed_on: string;
  }>(
    `select p.id, p.caption, p.status, p.scheduled_at, p.media_id, p.media_kind,
            coalesce(string_agg(t.platform, ','), '') as platforms,
            coalesce(string_agg(t.platform, ',') filter (where t.status = 'failed'), '') as failed_on
     from posts p
     left join post_targets t on t.post_id = p.id
     where p.business_id = $1
     group by p.id
     order by coalesce(p.scheduled_at, p.created_at) desc`,
    [ctx.business.id],
  );
  const approver = limitsFor(ctx).approvals && (ctx.role === "owner" || ctx.role === "admin");
  const posts: CalendarPost[] = rows.map((row) => ({
    id: row.id,
    caption: row.caption,
    status: row.status,
    awaitingApproval: row.status === "pending_approval",
    canApprove: approver && row.status === "pending_approval",
    scheduledAt: row.scheduled_at,
    mediaId: row.media_id,
    mediaKind: row.media_kind,
    platforms: row.platforms.split(",").filter(Boolean),
    failedOn: row.failed_on.split(",").filter(Boolean),
  }));

  if (show !== "all") {
    const view = CALENDAR_VIEWS.find((item) => item.id === show)!;
    const shown = posts.filter((post) => inView(post, show));
    return (
      <div id="ashlyn">
        <PostList title={view.label} empty={view.empty} posts={show === "scheduled" ? shown.reverse() : shown} timeZone={ctx.business.timezone} />
        <HelpChat />
      </div>
    );
  }

  const best = await loadBestTimes(ctx.business.id, ctx.business.timezone);
  return (
    <div id="ashlyn">
      <BestTimesPanel best={best} />
      <CalendarBoard posts={posts} timeZone={ctx.business.timezone} initialNow={new Date().toISOString()} />
      <HelpChat />
    </div>
  );
}
