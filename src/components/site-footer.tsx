import Link from "next/link";
import { Mark } from "@/components/ui";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--card)]">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Mark />
          <p className="mt-3 max-w-xs text-sm leading-6 text-[var(--muted)]">Schedule posts, follow the click, and see which links become customers.</p>
        </div>
        <div>
          <p className="text-sm font-medium">Product</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-[var(--muted)]">
            <Link href="/features/publishing">Publishing</Link>
            <Link href="/features/analytics">Analytics</Link>
            <Link href="/features/links">Links and bio</Link>
            <Link href="/features/reports">Reports</Link>
            <Link href="/features/team">Team</Link>
            <Link href="/features/email">Email campaigns</Link>
            <Link href="/integrations">Integrations</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">Plans</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-[var(--muted)]">
            <Link href="/pricing">Pricing</Link>
            <Link href="/signup">Get started</Link>
            <Link href="/login">Sign in</Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">Legal</p>
          <div className="mt-3 flex flex-col gap-2 text-sm text-[var(--muted)]">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/data-deletion">Data deletion</Link>
            <Link href="/credits">Photo credits</Link>
            <Link href="/accessibility">Accessibility</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
