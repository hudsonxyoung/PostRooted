import Link from "next/link";
import { MarketingNav } from "@/components/marketing-nav";
import { Magnetic } from "@/components/motion";
import { Button } from "@/components/ui";

const LINKS = [
  ["/features/publishing", "Publishing"],
  ["/features/analytics", "Analytics"],
  ["/features/links", "Links"],
  ["/features/email", "Email"],
  ["/integrations", "Integrations"],
  ["/pricing", "Pricing"],
  ["/login", "Sign in"],
];

export function MarketingHeader() {
  return (
    <header className="flex justify-center px-4 py-6">
      <nav
        aria-label="Main"
        className="relative flex w-full items-center justify-between gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] py-2 pl-5 pr-2 text-sm shadow-[0_8px_24px_rgba(28,23,20,0.06)] sm:w-auto sm:gap-1 sm:pl-4 lg:gap-2 lg:pl-6"
      >
        <Link href="/" className="serif text-xl sm:mr-1 sm:text-base md:text-lg lg:mr-3 lg:text-xl tracking-tight text-[var(--ink)]">PostRooted</Link>
        <MarketingNav links={LINKS} />
        <div className="flex items-center gap-2 lg:ml-3">
          <Button href="/signup" magnetic round>Start free</Button>
          <details className="sm:hidden">
            <summary className="flex cursor-pointer list-none items-center rounded-full border border-[var(--line)] px-4 py-2 font-medium text-[var(--ink)] [&::-webkit-details-marker]:hidden">Menu</summary>
            <div className="absolute inset-x-0 top-full z-40 mt-2 grid rounded-3xl border border-[var(--line)] bg-[var(--card)] p-2 shadow-[0_16px_40px_rgba(28,23,20,0.12)]">
              {LINKS.map(([href, label]) => (
                <Link key={href} href={href} className="rounded-2xl px-4 py-3 text-base text-[var(--ink)] hover:bg-[var(--paper)]">{label}</Link>
              ))}
            </div>
          </details>
        </div>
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
              ? "inline-flex items-center justify-center rounded-lg bg-[var(--ink)] px-8 py-4 text-base font-medium text-white shadow-lg hover:bg-black"
              : "inline-flex items-center justify-center rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--paper)]"
          }
        >
          Open Demo
        </button>
      </Magnetic>
    </form>
  );
}
