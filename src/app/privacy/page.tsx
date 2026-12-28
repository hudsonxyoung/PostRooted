import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/privacy",
  "PostRooted Privacy Policy",
  "How PostRooted stores account details, scheduled posts, contacts, and analytics for each business workspace.",
);

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Placeholder policy for PostRooted. Contact: [contact email].</p>
      <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--ink)]">
        <p>PostRooted stores the account details, business profile, scheduled posts, connected social account tokens, email contacts a business imports, and analytics needed to run the service.</p>
        <p>Campaign email includes an unsubscribe link. Unsubscribed, bounced, and complained addresses are kept on a suppression list so they are not emailed again.</p>
        <p>Connected platform tokens are encrypted for the workspace that connected them. We use platform APIs only to publish posts and read the metrics those platforms return.</p>
        <p>We do not sell personal data. You can ask PostRooted to delete workspace data by writing to [contact email]. Meta users can also use the data deletion page.</p>
        <p>This page is a starter template and should be replaced with the operator’s final policy before public launch.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
