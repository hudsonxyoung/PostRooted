import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/terms",
  "PostRooted Terms of Service",
  "Terms for using PostRooted to schedule posts, track links, and send opted-in email campaigns.",
);

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Terms of Service</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Draft terms for PostRooted. Not legal advice. Missing: [legal business name], [postal address], [contact email], governing law, and refund terms.</p>
      <div className="mt-6 space-y-4 text-sm leading-7">
        <p>PostRooted lets a business schedule posts, review sample or live analytics, and connect social accounts the business is allowed to manage.</p>
        <p>You are responsible for the content you publish and for following each platform’s rules. Live publishing depends on developer app approval and the permissions you grant.</p>
        <p>The Harbor & Pine demo is a read-only sample workspace. It is not a real customer account.</p>
        <p>These terms are a draft and must be replaced, and reviewed by a lawyer, before the app is offered publicly.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
