import type { BusinessContext } from "./auth";

export const PAST_DUE_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export function planAllowsPaidFeatures(
  ctx: Pick<BusinessContext, "demo"> & {
    business: { plan_status: string; plan_past_due_at?: string | null };
  },
  now = Date.now(),
): boolean {
  if (ctx.demo) return true;
  if (ctx.business.plan_status === "active" || ctx.business.plan_status === "trialing") return true;
  if (ctx.business.plan_status !== "past_due" || !ctx.business.plan_past_due_at) return false;
  return now - new Date(ctx.business.plan_past_due_at).getTime() < PAST_DUE_GRACE_MS;
}

export function requireActivePlan(ctx: BusinessContext): Response | null {
  if (planAllowsPaidFeatures(ctx)) return null;
  return Response.json({ error: "Choose a plan before using this feature." }, { status: 402 });
}
