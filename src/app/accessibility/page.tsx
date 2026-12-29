import { SiteFooter } from "@/components/site-footer";
import { Mark } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata(
  "/accessibility",
  "PostRooted Accessibility Statement",
  "Draft accessibility statement for PostRooted, including how to report a barrier.",
);

export default function AccessibilityPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Accessibility</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">Draft statement. Not a conformance claim. Contact is still missing: [contact email].</p>
      <div className="mt-6 space-y-4 text-sm leading-7">
        <p>PostRooted aims to meet WCAG 2.1 AA. This page is a draft and still needs an owner review.</p>
        <p>The marketing pages, demo, workspace, bio pages, and Ashlyn chat are being checked for keyboard use, contrast, labels, and text alternatives.</p>
        <p>If you find a barrier, email [contact email] and name the page.</p>
      </div>
      <SiteFooter />
    </main>
  );
}
