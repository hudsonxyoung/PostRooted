import { PlanPicker } from "@/components/plan-picker";
import { UsageMeter } from "@/components/plan-lock";
import { requireBusiness } from "@/lib/auth";
import { stripeClient } from "@/lib/billing";
import { workspaceUsage } from "@/lib/plan-usage";
import { planLimits } from "@/lib/platforms";

export default async function BillingPage() {
  const ctx = await requireBusiness();
  const stripeReady = Boolean(stripeClient());
  const usage = await workspaceUsage(ctx.business.id, ctx.business.plan, ctx.demo);
  const plan = planLimits(ctx.business.plan, ctx.demo);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Billing</h1>
        <p className="mt-1 text-[var(--muted)]">
          Current plan: {ctx.demo ? "Pro (demo)" : plan.label} · {ctx.business.plan_status}.{" "}
          {stripeReady
            ? "Stripe is configured. Checkout uses your Stripe keys."
            : "Billing is not available yet. A paid plan cannot be activated until Stripe is configured."}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {usage.meters.map((meter) => (
          <UsageMeter key={meter.label} label={meter.label} used={meter.used} cap={meter.cap} />
        ))}
      </div>
      {ctx.demo ? (
        <p className="text-sm text-[var(--muted)]">The demo stays on Pro so every feature is visible. Demo mode cannot change the plan.</p>
      ) : ctx.role === "owner" || ctx.role === "admin" ? (
        <PlanPicker current={ctx.business.plan} />
      ) : (
        <p className="text-sm text-[var(--muted)]">Owners and admins can change the plan.</p>
      )}
    </div>
  );
}
