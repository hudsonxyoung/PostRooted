import Link from "next/link";
import { Magnetic } from "@/components/motion";
import { Button, Mark } from "@/components/ui";

const LINKS = [
  ["/features/publishing", "Publishing"],
  ["/features/analytics", "Analytics"],
  ["/features/links", "Links"],
  ["/features/email", "Email"],
  ["/integrations", "Integrations"],
  ["/pricing", "Pricing"],
];

export function MarketingHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
      <Mark />
      <nav className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]" aria-label="Marketing">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="hover:text-[var(--ink)]">{label}</Link>
        ))}
        <Link href="/login">Sign in</Link>
        <Button href="/signup" magnetic>Start free</Button>
      </nav>
    </header>
  );
}

export function DemoButton({ size = "default" }: { size?: "default" | "hero" }) {
  return (
    <form action="/api/auth/demo" method="post">
      <Magnetic>
        <button
          type="submit"
          className={
            size === "hero"
              ? "inline-flex items-center justify-center rounded-full bg-[var(--ink)] px-8 py-4 text-base font-medium text-white shadow-lg hover:bg-black"
              : "inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--paper)]"
          }
        >
          Open Demo
        </button>
      </Magnetic>
    </form>
  );
}
