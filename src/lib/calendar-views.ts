export type CalendarView = "all" | "scheduled" | "approval" | "published" | "failed";

export const CALENDAR_VIEWS: { id: CalendarView; label: string; empty: string }[] = [
  { id: "all", label: "Calendar", empty: "" },
  { id: "scheduled", label: "Scheduled", empty: "Nothing is scheduled." },
  { id: "approval", label: "Needs approval", empty: "Nothing is waiting for approval." },
  { id: "published", label: "Published", empty: "Nothing has gone out yet." },
  { id: "failed", label: "Failed posts", empty: "No failed posts. Everything went out." },
];

export function calendarView(value: string | string[] | null | undefined): CalendarView {
  return CALENDAR_VIEWS.find((view) => view.id === value)?.id ?? "all";
}

export function calendarHref(view: CalendarView): string {
  return view === "all" ? "/app/calendar" : `/app/calendar?show=${view}`;
}

/** A post that failed on only some networks is in both Published and Failed. */
export function inView(post: { status: string; failedOn: string[] }, view: CalendarView): boolean {
  if (view === "all") return true;
  if (view === "scheduled") return post.status === "scheduled" || post.status === "publishing";
  if (view === "approval") return post.status === "pending_approval";
  if (view === "published") return post.status === "published";
  return post.status === "failed" || post.failedOn.length > 0;
}
