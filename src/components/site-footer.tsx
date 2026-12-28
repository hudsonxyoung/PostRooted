import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-4 px-6 py-8 text-sm text-[var(--muted)]">
      <Link href="/privacy">Privacy Policy</Link>
      <Link href="/terms">Terms of Service</Link>
      <Link href="/data-deletion">Data deletion</Link>
    </footer>
  );
}
