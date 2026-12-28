import { sqlOne } from "./db";
import { planLimits, type PlanLimits } from "./platforms";
import type { BusinessContext } from "./auth";

export function limitsFor(ctx: BusinessContext): PlanLimits {
  return planLimits(ctx.business.plan, ctx.demo);
}

export function upgradeMessage(feature: string, plan: string): string {
  return `${feature} is not included on ${plan}. Upgrade on Billing to unlock it.`;
}

export async function countRows(sqlText: string, params: unknown[]): Promise<number> {
  const row = await sqlOne<{ n: number }>(sqlText, params);
  return row?.n ?? 0;
}

export async function postsThisMonth(businessId: string): Promise<number> {
  return countRows(
    `select count(*)::int as n from posts
     where business_id = $1 and created_at >= date_trunc('month', now())`,
    [businessId],
  );
}

export async function storageUsed(businessId: string): Promise<number> {
  const row = await sqlOne<{ n: string | number }>(
    "select coalesce(sum(coalesce(byte_size, octet_length(bytes))),0) as n from media_assets where business_id = $1",
    [businessId],
  );
  return Number(row?.n ?? 0);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function capLabel(value: number | null, suffix = ""): string {
  return value == null ? `Unlimited${suffix}` : `${value.toLocaleString()}${suffix}`;
}
