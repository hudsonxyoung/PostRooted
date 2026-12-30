"use client";

import { zoneName } from "@/lib/plain";
import { useMemo, useState } from "react";
import { PlatformMark } from "@/components/platform-marks";
import { ApprovePost } from "@/components/approve-post";
import { DeletePost } from "@/components/delete-post";
import { LiquidHeart, TabPill } from "@/components/motion";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

export type CalendarPost = {
  id: string;
  caption: string;
  status: string;
  awaitingApproval: boolean;
  canApprove: boolean;
  scheduledAt: string | null;
  mediaId: string | null;
  mediaKind: string;
  platforms: string[];
  failedOn: string[];
};

const DEFAULT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

function parts(value: string, timeZone: string) {
  const date = new Date(value);
  const bag = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
    year: "numeric",
  }).formatToParts(date);
  const read = (type: string) => bag.find((part) => part.type === type)?.value ?? "";
  return {
    weekday: read("weekday"),
    month: read("month"),
    day: Number(read("day")),
    year: Number(read("year")),
    hour: Number(read("hour")),
    minute: read("minute"),
    label: `${read("hour")}:${read("minute")}`,
  };
}

function monthNumber(value: Date, timeZone: string) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone, month: "numeric" }).format(value));
}

function startOfWeek(anchor: Date, timeZone: string) {
  const local = parts(anchor.toISOString(), timeZone);
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(local.weekday);
  const mondayOffset = weekdayIndex === 0 ? -6 : 1 - weekdayIndex;
  const noon = Date.UTC(local.year, monthNumber(anchor, timeZone) - 1, local.day, 12);
  return new Date(noon + mondayOffset * 86400000);
}

export function CalendarBoard({
  posts,
  timeZone,
  initialNow,
}: {
  posts: CalendarPost[];
  timeZone: string;
  initialNow: string;
}) {
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [anchor] = useState(() => new Date(initialNow));
  const [platform, setPlatform] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const visible = useMemo(
    () => posts.filter((post) => platform === "all" || post.platforms.includes(platform)),
    [posts, platform],
  );

  const toApprove = visible.filter((post) => post.canApprove);

  const weekStart = startOfWeek(anchor, timeZone);
  const days = Array.from({ length: 7 }, (_, index) => new Date(weekStart.getTime() + index * 86400000));
  const start = parts(days[0].toISOString(), timeZone);
  const end = parts(days[6].toISOString(), timeZone);
  const rangeLabel = start.month === end.month
    ? `${start.month} ${start.day} to ${end.day}, ${end.year}`
    : `${start.month} ${start.day} to ${end.month} ${end.day}, ${end.year}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="serif text-4xl">{view === "week" ? rangeLabel : view === "day" ? "Today" : "This month"}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Times shown in {zoneName(timeZone)}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TabPill
            label="Calendar view"
            value={view}
            items={[
              { id: "day", label: "Day" },
              { id: "week", label: "Week" },
              { id: "month", label: "Month" },
            ]}
            onChange={(id) => setView(id as "day" | "week" | "month")}
          />
          <button type="button" className="rounded-lg border border-[var(--line)] bg-white px-3 py-1.5 text-sm" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
            Filters
          </button>
          <a href="#ashlyn" className="rounded-lg border border-[var(--gold)] px-3 py-1.5 text-sm text-[var(--gold)]">
            AI assist
          </a>
        </div>
      </div>
      {filtersOpen ? (
        <label className="block max-w-xs text-sm">
          Platform
          <select className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" value={platform} onChange={(event) => setPlatform(event.target.value)}>
            <option value="all">All platforms</option>
            {Object.entries(PLATFORM_META).map(([id, meta]) => (
              <option key={id} value={id}>{meta.name}</option>
            ))}
          </select>
        </label>
      ) : null}

      {toApprove.length > 0 ? (
        <section aria-labelledby="to-approve" className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-4">
          <h2 id="to-approve" className="serif text-2xl">Waiting for approval</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">These posts will not go out until you approve them. If the time has passed, approving posts it right away.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {toApprove.map((post) => (
              <li key={post.id}><PostCard post={post} timeZone={timeZone} showDate /></li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="md:hidden">
        <Agenda posts={visible} timeZone={timeZone} />
      </div>

      <div className="hidden md:block">
        {view === "week" ? <WeekGrid days={days} posts={visible} timeZone={timeZone} /> : null}
        {view === "day" ? <WeekGrid days={[anchor]} posts={visible} timeZone={timeZone} /> : null}
        {view === "month" ? <MonthGrid anchor={anchor} posts={visible} timeZone={timeZone} /> : null}
      </div>
    </div>
  );
}

/** One kind of post, such as Failed posts, from the calendar menu. */
export function PostList({ title, empty, posts, timeZone }: { title: string; empty: string; posts: CalendarPost[]; timeZone: string }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="serif text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{posts.length ? `Times shown in ${zoneName(timeZone)}.` : empty}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id}><PostCard post={post} timeZone={timeZone} showDate /></li>
        ))}
      </ul>
    </div>
  );
}

function WeekGrid({ days, posts, timeZone }: { days: Date[]; posts: CalendarPost[]; timeZone: string }) {
  return (
    <div className="relative overflow-x-auto rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)]">
      <div className="grid min-w-[720px]" style={{ gridTemplateColumns: `4.5rem repeat(${days.length}, minmax(0, 1fr))` }}>
        <div className="border-b border-[var(--line)]" />
        {days.map((day) => {
          const stamp = parts(day.toISOString(), timeZone);
          return (
            <div key={day.toISOString()} className="border-b border-l border-[var(--line)] px-2 py-3 text-sm font-medium">
              {stamp.weekday} {stamp.day}
            </div>
          );
        })}
        {hoursFor(days, posts, timeZone).map((hour) => (
          <HourRow key={hour} hour={hour} days={days} posts={posts} timeZone={timeZone} />
        ))}
      </div>
    </div>
  );
}

function hoursFor(days: Date[], posts: CalendarPost[], timeZone: string) {
  const hours = new Set(DEFAULT_HOURS);
  for (const post of posts) {
    if (!post.scheduledAt) continue;
    const when = parts(post.scheduledAt, timeZone);
    const inView = days.some((day) => {
      const stamp = parts(day.toISOString(), timeZone);
      return stamp.year === when.year && stamp.month === when.month && stamp.day === when.day;
    });
    if (inView) hours.add(when.hour);
  }
  return [...hours].sort((a, b) => a - b);
}

function HourRow({ hour, days, posts, timeZone }: { hour: number; days: Date[]; posts: CalendarPost[]; timeZone: string }) {
  const label = hour === 12 ? "12 PM" : hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
  return (
    <>
      <div className="border-b border-[var(--line)] px-2 py-3 text-xs text-[var(--muted)]">{label}</div>
      {days.map((day) => {
        const stamp = parts(day.toISOString(), timeZone);
        const slot = posts.filter((post) => {
          if (!post.scheduledAt) return false;
          const when = parts(post.scheduledAt, timeZone);
          return when.year === stamp.year && when.month === stamp.month && when.day === stamp.day && when.hour === hour;
        });
        return (
          <div key={`${day.toISOString()}-${hour}`} className="min-h-24 space-y-2 border-b border-l border-[var(--line)] p-2">
            {slot.map((post) => <PostCard key={post.id} post={post} timeZone={timeZone} />)}
          </div>
        );
      })}
    </>
  );
}

function MonthGrid({ anchor, posts, timeZone }: { anchor: Date; posts: CalendarPost[]; timeZone: string }) {
  const stamp = parts(anchor.toISOString(), timeZone);
  const month = monthNumber(anchor, timeZone);
  const daysInMonth = new Date(Date.UTC(stamp.year, month, 0)).getUTCDate();
  return (
    <div className="grid grid-cols-7 gap-2">
      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        const dayPosts = posts.filter((post) => post.scheduledAt && parts(post.scheduledAt, timeZone).day === day && parts(post.scheduledAt, timeZone).year === stamp.year);
        return (
          <div key={day} className="min-h-28 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-2">
            <p className="text-xs text-[var(--muted)]">{day}</p>
            {dayPosts.slice(0, 2).map((post) => <PostCard key={post.id} post={post} timeZone={timeZone} compact />)}
          </div>
        );
      })}
    </div>
  );
}

function Agenda({ posts, timeZone }: { posts: CalendarPost[]; timeZone: string }) {
  const ordered = [...posts].filter((post) => post.scheduledAt).sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt)));
  return (
    <ol className="space-y-3">
      {ordered.map((post) => (
        <li key={post.id}><PostCard post={post} timeZone={timeZone} /></li>
      ))}
    </ol>
  );
}

function PostCard({ post, timeZone, compact = false, showDate = false }: { post: CalendarPost; timeZone: string; compact?: boolean; showDate?: boolean }) {
  const when = post.scheduledAt ? parts(post.scheduledAt, timeZone) : null;
  const time = when ? new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", ...(showDate ? { month: "short", day: "numeric" } : {}) }).format(new Date(post.scheduledAt!)) : "Unscheduled";
  return (
    <article className="rounded-2xl border border-[var(--line)] border-l-4 border-l-[var(--pine-dark)] bg-white p-2 shadow-sm">
      <p className="text-xs font-semibold text-[var(--pine)]">{time}</p>
      {post.awaitingApproval ? <p className="text-xs text-[var(--gold)]">Waiting for approval</p> : null}
      {post.failedOn.length ? <p className="text-xs text-[var(--clay)]">Did not go out on {post.failedOn.map((id) => PLATFORM_META[id as PlatformId]?.name ?? id).join(", ")}</p> : null}
      {post.mediaId && !compact ? (
        <div className="relative mt-2 overflow-hidden rounded-xl">
          <img src={`/api/media/${post.mediaId}`} alt="" className="h-20 w-full object-cover" />
          {post.mediaKind === "video" ? <span className="absolute left-2 top-2 rounded-sm bg-[var(--ink)] px-2 py-0.5 text-[10px] text-white">Video</span> : null}
        </div>
      ) : null}
      <p className={`mt-2 text-sm leading-5 ${compact ? "truncate" : "line-clamp-3"}`}>{post.caption}</p>
      {post.canApprove ? <ApprovePost id={post.id} /> : null}
      <div className="mt-2 flex items-center justify-between gap-2">
        <LiquidHeart />
        <DeletePost id={post.id} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {post.platforms.map((platform) => (
          <span key={platform} className="inline-flex h-5 w-5 items-center justify-center overflow-hidden rounded-full" title={PLATFORM_META[platform as PlatformId]?.name ?? platform}>
            <span className="sr-only">{PLATFORM_META[platform as PlatformId]?.name ?? platform}</span>
            <span className="origin-center scale-50" aria-hidden="true">
              <PlatformMark platform={platform as PlatformId} />
            </span>
          </span>
        ))}
      </div>
    </article>
  );
}
