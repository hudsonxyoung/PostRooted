import { Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { formatWhen, zonedParts } from "@/lib/queries";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";
import { ApprovePost } from "@/components/approve-post";
import { limitsFor } from "@/lib/plan-guard";
import { PlanLock } from "@/components/plan-lock";

export default async function CalendarPage() {
  const ctx = await requireBusiness();
  const posts = await sql<{
    id: string;
    caption: string;
    status: string;
    scheduled_at: string | null;
    published_at: string | null;
    platforms: string;
  }>(
    `select p.id, p.caption, p.status, p.scheduled_at, p.published_at,
            coalesce(string_agg(t.platform, ','), '') as platforms
     from posts p
     left join post_targets t on t.post_id = p.id
     where p.business_id = $1
     group by p.id
     order by coalesce(p.scheduled_at, p.created_at) desc`,
    [ctx.business.id],
  );

  const now = new Date();
  const today = zonedParts(now, ctx.business.timezone);
  const year = today.year;
  const month = today.month - 1;
  const first = new Date(Date.UTC(year, month, 1));
  const startPad = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Array.from({ length: startPad + daysInMonth }, (_, index) => {
    const day = index - startPad + 1;
    return day > 0 ? day : null;
  });

  function postsOn(day: number) {
    return posts.filter((post) => {
      const stamp = post.scheduled_at ?? post.published_at;
      if (!stamp) return false;
      const date = zonedParts(new Date(stamp), ctx.business.timezone);
      return date.year === year && date.month === month + 1 && date.day === day;
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Calendar</h1>
        <p className="mt-1 text-[var(--muted)]">
          {new Date(Date.UTC(year, month, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })} · times shown in {ctx.business.timezone}. Scheduled posts publish automatically.
        </p>
      </div>
      <Card>
        <div className="grid grid-cols-7 gap-2 text-center text-xs uppercase tracking-wide text-[var(--muted)]">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day}>{day}</div>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-2">
          {cells.map((day, index) => (
            <div key={index} className="min-h-24 rounded-2xl bg-[var(--paper)] p-2 text-left">
              {day ? <p className="text-xs text-[var(--muted)]">{day}</p> : null}
              {day
                ? postsOn(day).slice(0, 2).map((post) => (
                    <p key={post.id} className="mt-1 truncate rounded-md bg-white px-1 py-0.5 text-[11px]">
                      {post.status === "published" ? "●" : "○"} {post.caption}
                    </p>
                  ))
                : null}
            </div>
          ))}
        </div>
      </Card>
      {limitsFor(ctx).approvals ? (
        <p className="text-sm text-[var(--muted)]">Pro approvals are on. Posts from members wait for an owner or admin before they schedule.</p>
      ) : (
        <PlanLock feature="Post approvals" plan={limitsFor(ctx).label} />
      )}
      <Card>
        <h2 className="serif text-2xl">Queue</h2>
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {posts.map((post) => (
            <li key={post.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="max-w-2xl text-sm">{post.caption}</p>
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--paper)] px-2 py-1 text-xs uppercase tracking-wide">{post.status}</span>
                  {post.status === "pending_approval" && (ctx.role === "owner" || ctx.role === "admin" || ctx.demo) ? <ApprovePost id={post.id} /> : null}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {formatWhen(post.scheduled_at ?? post.published_at, ctx.business.timezone)} ·{" "}
                {post.platforms
                  .split(",")
                  .filter(Boolean)
                  .map((platform) => PLATFORM_META[platform as PlatformId]?.short ?? platform)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
