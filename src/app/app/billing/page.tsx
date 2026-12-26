import { PlanPicker } from "@/components/plan-picker";
import { requireBusiness } from "@/lib/auth";
import { stripeClient } from "@/lib/billing";

export default async function BillingPage() {
  const ctx = await requireBusiness();
  const stripeReady = Boolean(stripeClient());
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Billing</h1>
        <p className="mt-1 text-[var(--muted)]">
          Current plan: {ctx.business.plan ?? "none"} · {ctx.business.plan_status}.{" "}
          {stripeReady
            ? "Stripe is configured. Checkout uses your Stripe keys."
            : "Stripe keys are not set, so choosing a plan activates it in test demo mode."}
        </p>
      </div>
      {ctx.role === "owner" || ctx.role === "admin" ? (
        <PlanPicker current={ctx.business.plan} />
      ) : (
        <p className="text-sm text-[var(--muted)]">Owners and admins can change the plan.</p>
      )}
    </div>
  );
}
