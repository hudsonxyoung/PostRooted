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
      <p className="mt-2 text-sm text-[var(--muted)]">Draft policy for PostRooted. Not legal advice. Business name, postal address, and contact email are still missing: [legal business name], [postal address], [contact email].</p>
      <div className="mt-6 space-y-4 text-sm leading-7 text-[var(--ink)]">
        <p>PostRooted stores the account details, business profile, scheduled posts, connected social account tokens, email contacts a business imports, and analytics needed to run the service.</p>
        <p>Campaign email includes an unsubscribe link. Unsubscribed, bounced, and complained addresses are kept on a suppression list so they are not emailed again.</p>
        <p>Connected platform tokens are encrypted for the workspace that connected them. We use platform APIs only to publish posts and read the metrics those platforms return.</p>
        <p>The site uses an essential sign-in cookie. An optional Ashlyn cookie and conversion tracking stay off until a visitor accepts them in the cookie banner. Campaign email can include an open pixel and tracked links. This draft still needs a lawyer’s review for EU, UK, and California visitors.</p>
        <p>Ashlyn sends the question text to Anthropic when AI answers are on. When you ask for caption help, the text you typed, your business name, and the tone you picked are sent too. Ashlyn does not receive workspace contacts, other posts, or analytics. Questions that appear to involve money or private information are saved and passed to the owner of PostRooted, with your account email or the email you leave in the chat.</p>
        <p>If you join the waitlist, we keep your business name and email to contact you about PostRooted opening. To stop abuse, we keep the internet address of visitors who sign in, follow a tracked link, or send a form for up to about a day.</p>
        <p>We do not sell personal data. You can ask PostRooted to delete workspace data by writing to [contact email]. Meta users can also use the data deletion page.</p>
        <p>This page is a draft and must be replaced with the operator’s final policy, reviewed by a lawyer, before public launch.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
