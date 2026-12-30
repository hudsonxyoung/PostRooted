import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { planAllowsPaidFeatures } from "@/lib/plan-access";
import { AppShell } from "@/components/app-shell";
import { ManageSubscription } from "@/components/manage-subscription";
import { PageReveal } from "@/components/page-reveal";
import { Tick } from "@/components/tick";
import { requireBusiness } from "@/lib/auth";
import { NOINDEX } from "@/lib/seo";
import { limitsFor } from "@/lib/plan-guard";
import { publishDuePosts } from "@/lib/publisher";
import { startScheduler } from "@/lib/scheduler";
import { isSiteOwner } from "@/lib/site-owner";

export const metadata: Metadata = {
  title: "PostRooted workspace",
  ...NOINDEX,
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const building =
    process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
  if (!building) startScheduler();
  let ctx;
  try {
    ctx = await requireBusiness();
  } catch {
    redirect("/login");
  }
  const pathname = (await headers()).get("x-pathname") ?? "";
  const billingPage = pathname === "/app/billing" || pathname.startsWith("/app/billing/");
  if (!planAllowsPaidFeatures(ctx) && !billingPage) redirect("/app/billing");
  if (!building && planAllowsPaidFeatures(ctx)) await publishDuePosts(10, ctx.business.id);
  const grace = !ctx.demo && ctx.business.plan_status === "past_due" && planAllowsPaidFeatures(ctx);
  return (
    <AppShell business={ctx.business.name} user={ctx.user.name} siteOwner={await isSiteOwner()} approvals={limitsFor(ctx).approvals}>
      {grace ? (
        <div className="mb-5 rounded-2xl border border-[var(--clay)] bg-[#f7f1e4] px-4 py-3 text-sm">
          A recent payment did not go through. Paid features stay on for 3 days.{" "}
          {ctx.role === "owner" || ctx.role === "admin" ? <ManageSubscription /> : <a href="/app/billing" className="underline">Open billing</a>}
        </div>
      ) : null}
      <div className="mb-5 rounded-2xl border border-[var(--line)] bg-[#f7f1e4] px-4 py-3 text-sm text-[var(--muted)]">
        {ctx.demo
          ? "Demo mode, nothing is actually posted. This is a sample coffee shop. Plans, teammates, and real platform accounts stay locked, and the sample resets periodically."
          : "Sample-data mode is on for every platform until developer apps are approved. Posts still publish on the schedule, and analytics use realistic sample metrics."}
      </div>
      <Tick />
      <PageReveal>{children}</PageReveal>
    </AppShell>
  );
}
