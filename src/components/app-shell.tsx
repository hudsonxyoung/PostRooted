"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Mark } from "@/components/ui";
import { CALENDAR_VIEWS, calendarHref, calendarView } from "@/lib/calendar-views";

const NAV = [
  ["/app", "Overview"],
  ["/app/calendar", "Calendar"],
  ["/app/compose", "Compose"],
  ["/app/media", "Media"],
  ["/app/analytics", "Analytics"],
  ["/app/conversions", "Conversions"],
  ["/app/links", "Links & bio"],
  ["/app/contacts", "Contacts"],
  ["/app/campaigns", "Campaigns"],
  ["/app/reports", "Reports"],
  ["/app/accounts", "Accounts"],
  ["/app/team", "Team"],
  ["/app/billing", "Billing"],
  ["/app/settings", "Settings"],
];

export function AppShell({
  business,
  user,
  siteOwner = false,
  approvals = false,
  children,
}: {
  business: string;
  user: string;
  siteOwner?: boolean;
  approvals?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const calendar = pathname === "/app/calendar";

  return (
    <div className={`min-h-screen lg:grid ${calendar ? "lg:grid-cols-[240px_200px_minmax(0,1fr)]" : "lg:grid-cols-[240px_minmax(0,1fr)]"}`}>
      <aside className="border-b border-[var(--line)] bg-[var(--card)] px-4 py-5 lg:border-b-0 lg:border-r">
        <Mark />
        <p className="mt-4 text-sm font-medium">{business}</p>
        <p className="text-xs text-[var(--muted)]">{user}</p>
        <nav className="mt-6 flex flex-wrap gap-2 lg:flex-col">
          {NAV.map(([href, label]) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active ? "bg-[var(--pine)] text-white" : "text-[var(--muted)] hover:bg-[var(--paper)]"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        {siteOwner ? <Link href="/owner" className="mt-6 block text-sm text-[var(--pine)] underline">Your customers</Link> : null}
        <button type="button" onClick={logout} className="mt-6 text-sm text-[var(--muted)]">
          Sign out
        </button>
      </aside>
      {calendar ? <CalendarMenu approvals={approvals} /> : null}
      <main className="min-w-0 px-5 py-6 lg:px-8">{children}</main>
    </div>
  );
}

/** Sits beside the main menu, only on Calendar. */
function CalendarMenu({ approvals }: { approvals: boolean }) {
  const current = calendarView(useSearchParams().get("show"));
  return (
    <aside className="bg-[var(--pine-dark)] px-4 py-5 text-white">
      <p className="serif text-xl" aria-hidden="true">Calendar</p>
      <Link href="/app/compose" className="mt-4 inline-block rounded-lg bg-white px-3 py-2 text-sm font-medium text-[var(--pine-dark)] lg:block">New post</Link>
      <nav className="mt-4 flex flex-wrap gap-2 lg:flex-col" aria-label="Calendar">
        {CALENDAR_VIEWS.filter((view) => view.id !== "approval" || approvals || current === "approval").map((view) => (
          <Link
            key={view.id}
            href={calendarHref(view.id)}
            aria-current={view.id === current ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${view.id === current ? "bg-white/20 font-medium" : "hover:bg-white/10"}`}
          >
            {view.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
