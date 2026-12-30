"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Mark } from "@/components/ui";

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
  children,
}: {
  business: string;
  user: string;
  siteOwner?: boolean;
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
  const calendarNav = [
    ["/app/calendar", "Calendar"],
    ["/app/compose", "Posts"],
    ["/app/analytics", "Analytics"],
    ["/app/links", "Links"],
    ["/app/campaigns", "Email"],
  ];

  if (calendar) {
    return (
      <div className="min-h-screen bg-[var(--paper)] lg:grid lg:grid-cols-[240px_1fr]">
        <aside className="bg-[var(--pine-dark)] px-4 py-5 text-white">
          <Mark tone="light" />
          <details className="mt-4 lg:hidden">
            <summary className="cursor-pointer text-sm">Menu</summary>
            <nav className="mt-3 flex flex-col gap-2" aria-label="Calendar">
              {calendarNav.map(([href, label]) => (
                <Link key={href} href={href} className={`rounded-lg px-3 py-2 text-sm ${pathname === href ? "bg-[#3e9a70] text-[var(--ink)]" : "text-white"}`}>
                  {label}
                </Link>
              ))}
            </nav>
          </details>
          <nav className="mt-8 hidden gap-2 lg:flex lg:flex-col" aria-label="Calendar">
            {calendarNav.map(([href, label]) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${active ? "bg-[#3e9a70] text-[var(--ink)]" : "text-white hover:bg-white/10"}`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <p className="mt-6 text-xs text-white/80">{business}</p>
          <button type="button" onClick={logout} className="mt-3 text-sm text-white">
            Sign out
          </button>
        </aside>
        <main className="px-5 py-6 lg:px-8">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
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
      <main className="px-5 py-6 lg:px-8">{children}</main>
    </div>
  );
}
