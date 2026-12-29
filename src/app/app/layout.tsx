import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Tick } from "@/components/tick";
import { requireBusiness } from "@/lib/auth";
import { NOINDEX } from "@/lib/seo";
import { publishDuePosts } from "@/lib/publisher";
import { startScheduler } from "@/lib/scheduler";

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
  if (ctx.business.plan_status !== "active") redirect("/onboarding");
  if (!building) await publishDuePosts(10, ctx.business.id);
  return (
    <AppShell business={ctx.business.name} user={ctx.user.name}>
      <div className="mb-5 rounded-2xl border border-[var(--line)] bg-[#f7f1e4] px-4 py-3 text-sm text-[var(--muted)]">
        {ctx.demo
          ? "Demo mode, nothing is actually posted. Harbor & Pine is a sample workspace. Plans, teammates, and real platform accounts stay locked, and the sample resets periodically."
          : "Sample-data mode is on for every platform until developer apps are approved. Posts still publish on the schedule, and analytics use realistic sample metrics."}
      </div>
      <Tick />
      {children}
    </AppShell>
  );
}
