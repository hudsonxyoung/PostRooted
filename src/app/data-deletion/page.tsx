import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";

export default function DataDeletionPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Data deletion</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Placeholder instructions for [Business name]. Contact: [contact email].</p>
      <div className="mt-6 space-y-4 text-sm leading-7">
        <p>To delete a Sprout workspace, email [contact email] from the account owner’s address and name the business.</p>
        <p>If you connected Facebook or Instagram, you can also remove Sprout from your Meta account settings. Meta then calls Sprout’s data deletion callback, which removes stored Meta tokens and returns a confirmation code.</p>
        <p>Check a confirmation code on the data deletion status page.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
