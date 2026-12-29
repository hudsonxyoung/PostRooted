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
  children,
}: {
  business: string;
  user: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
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
                className={`whitespace-nowrap rounded-full px-3 py-2 text-sm ${active ? "bg-[var(--pine)] text-white" : "text-[var(--muted)] hover:bg-[var(--paper)]"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={logout} className="mt-6 text-sm text-[var(--muted)]">
          Sign out
        </button>
      </aside>
      <main className="px-5 py-6 lg:px-8">{children}</main>
    </div>
  );
}
