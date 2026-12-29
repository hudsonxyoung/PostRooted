import type { BusinessContext } from "./auth";
import { allowHit } from "./rate-limit";
import { planAllowsPaidFeatures } from "./plan-access";
import { requireVerified } from "./verify";

export const CONFIRM_HOURLY_CAP = 20;
export const CONFIRM_DAILY_CAP = 100;

export async function requireContactAccess(ctx: BusinessContext): Promise<Response | null> {
  const unverified = await requireVerified(ctx);
  if (unverified) return unverified;
  if (!planAllowsPaidFeatures(ctx)) {
    return Response.json({ error: "Choose a plan before adding email contacts." }, { status: 402 });
  }
  return null;
}

export async function allowConfirmMail(businessId: string, email: string): Promise<boolean> {
  if (!(await allowHit(`confirm-address:${businessId}:${email}`, 1, "24 hours"))) return false;
  if (!(await allowHit(`confirm-hour:${businessId}`, CONFIRM_HOURLY_CAP, "1 hour"))) return false;
  if (!(await allowHit(`confirm-day:${businessId}`, CONFIRM_DAILY_CAP, "1 day"))) return false;
  return true;
}
