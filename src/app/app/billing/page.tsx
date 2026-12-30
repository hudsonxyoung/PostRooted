import { ManageSubscription } from "@/components/manage-subscription";
import { PlanPicker } from "@/components/plan-picker";
import { sqlOne } from "@/lib/db";
import { UsageMeter } from "@/components/plan-lock";
import { requireBusiness } from "@/lib/auth";
import { stripeClient } from "@/lib/billing";
import { workspaceUsage } from "@/lib/plan-usage";
import { planLimits } from "@/lib/platforms";

export default async function BillingPage() {
  const ctx = await requireBusiness();
  const stripeReady = Boolean(stripeClient());
  const billing = await sqlOne<{ stripe_customer_id: string | null; stripe_subscription_id: string | null; plan_ends_at: string | null }>(
    "select stripe_customer_id, stripe_subscription_id, plan_ends_at from businesses where id = $1",
    [ctx.business.id],
  );
  const usage = await workspaceUsage(ctx.business.id, ctx.business.plan, ctx.demo);
  const plan = planLimits(ctx.business.plan, ctx.demo);
  const endsOn =
    billing?.plan_ends_at && ctx.business.plan_status !== "canceled"
      ? new Date(billing.plan_ends_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: ctx.business.timezone })
      : null;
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
      {endsOn ? (
        <div className="rounded-lg border border-[var(--line)] bg-[var(--card)] p-4">
          <p className="font-semibold">Your {plan.label} plan ends on {endsOn}.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Your cancellation went through. You keep everything in {plan.label} until then, and it won&apos;t renew. Changed your mind? Open Manage subscription before that date.
          </p>
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {usage.meters.map((meter) => (
          <UsageMeter key={meter.label} label={meter.label} used={meter.used} cap={meter.cap} />
        ))}
      </div>
      {ctx.demo ? (
        <p className="text-sm text-[var(--muted)]">The demo stays on Pro so every feature is visible. Demo mode cannot change the plan.</p>
      ) : !stripeReady ? (
        <p className="text-sm text-[var(--muted)]">Billing is not available yet. Subscription changes stay closed until Stripe is configured.</p>
      ) : ctx.role === "owner" || ctx.role === "admin" ? (
        <div className="space-y-4">
          {billing?.stripe_customer_id ? <ManageSubscription /> : null}
          {billing?.stripe_subscription_id && ctx.business.plan_status !== "canceled" ? (
            <p className="text-sm text-[var(--muted)]">This workspace already has a subscription. Use Manage subscription to change the plan, update the payment method, or cancel.</p>
          ) : (
            <PlanPicker current={ctx.business.plan} />
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">Owners and admins can change the plan.</p>
      )}
    </div>
  );
}
