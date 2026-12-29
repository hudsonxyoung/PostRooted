import Link from "next/link";
import { Button, Mark } from "@/components/ui";

const LINKS = [
  ["/features/publishing", "Publishing"],
  ["/features/analytics", "Analytics"],
  ["/features/links", "Links"],
  ["/features/email", "Email"],
  ["/pricing", "Pricing"],
];

export function MarketingHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
      <Link href="/" aria-label="PostRooted home"><Mark /></Link>
      <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Marketing">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="hover:text-[var(--pine)]">{label}</Link>
        ))}
        <Link href="/login">Sign in</Link>
        <Button href="/signup">Start free</Button>
      </nav>
      <details className="relative md:hidden">
        <summary className="cursor-pointer list-none rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
          Menu
        </summary>
        <nav className="absolute right-0 z-30 mt-2 flex w-56 flex-col gap-1 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-3 shadow-lg" aria-label="Marketing menu">
          {[...LINKS, ["/login", "Sign in"], ["/signup", "Start free"]].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-3 py-2 hover:bg-[var(--paper)]">{label}</Link>
          ))}
        </nav>
      </details>
    </header>
  );
}

export function DemoButton() {
  return (
    <form action="/api/auth/demo" method="post">
      <button type="submit" className="inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--paper)]">
        Open Demo
      </button>
    </form>
  );
}
