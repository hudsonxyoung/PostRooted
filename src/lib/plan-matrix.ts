import { PLAN_LIMITS, type PlanId } from "./platforms";

function yn(value: boolean): string {
  return value ? "✓" : "—";
}

function cap(value: number | null, suffix = ""): string {
  return value == null ? "Unlimited" : `${value.toLocaleString()}${suffix}`;
}

function storage(bytes: number): string {
  if (bytes < 1024 * 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;
  return `${Math.round(bytes / (1024 * 1024 * 1024))} GB`;
}

export const PLAN_MATRIX: [string, string, string, string][] = [
  ["Monthly price", `$${PLAN_LIMITS.starter.price}`, `$${PLAN_LIMITS.growth.price}`, `$${PLAN_LIMITS.pro.price}`],
  ["Connected accounts", "3, one per platform", "6, one per platform", "12, up to 3 per platform"],
  ["Team seats", "1", "3", "10"],
  ["Scheduled posts / month", cap(PLAN_LIMITS.starter.postsPerMonth), cap(PLAN_LIMITS.growth.postsPerMonth), cap(PLAN_LIMITS.pro.postsPerMonth)],
  ["Media storage", storage(PLAN_LIMITS.starter.storageBytes), storage(PLAN_LIMITS.growth.storageBytes), storage(PLAN_LIMITS.pro.storageBytes)],
  ["Cloud imports", "Camera roll / device upload", "Google Photos, Drive, Dropbox", "Google Photos, Drive, Dropbox"],
  ["Analytics history", "30 days", "1 year", "Unlimited"],
  ["Per-account summaries", "✓", "✓", "✓"],
  ["Account comparison", yn(PLAN_LIMITS.starter.accountComparison), yn(PLAN_LIMITS.growth.accountComparison), yn(PLAN_LIMITS.pro.accountComparison)],
  ["Conversion goals", cap(PLAN_LIMITS.starter.goals), cap(PLAN_LIMITS.growth.goals), cap(PLAN_LIMITS.pro.goals)],
  ["Attribution", "By goal", "Goal, platform, account, post", "Full, including campaign and link"],
  ["CSV / offline conversion import", yn(PLAN_LIMITS.starter.conversionImport), yn(PLAN_LIMITS.growth.conversionImport), yn(PLAN_LIMITS.pro.conversionImport)],
  ["Tracked links", cap(PLAN_LIMITS.starter.links), cap(PLAN_LIMITS.growth.links), cap(PLAN_LIMITS.pro.links)],
  ["Bio page", yn(PLAN_LIMITS.starter.bio), yn(PLAN_LIMITS.growth.bio), yn(PLAN_LIMITS.pro.bio)],
  ["Campaign emails / month", PLAN_LIMITS.starter.emails.toLocaleString(), PLAN_LIMITS.growth.emails.toLocaleString(), PLAN_LIMITS.pro.emails.toLocaleString()],
  ["Email contacts", PLAN_LIMITS.starter.contacts.toLocaleString(), PLAN_LIMITS.growth.contacts.toLocaleString(), PLAN_LIMITS.pro.contacts.toLocaleString()],
  ["Sender domain verification", yn(PLAN_LIMITS.starter.senderDomain), yn(PLAN_LIMITS.growth.senderDomain), yn(PLAN_LIMITS.pro.senderDomain)],
  ["Weekly CSV / PDF reports", "✓", "✓", "✓"],
  ["Shareable report link", yn(PLAN_LIMITS.starter.shareReports), yn(PLAN_LIMITS.growth.shareReports), yn(PLAN_LIMITS.pro.shareReports)],
  ["Branded / white-label reports", yn(PLAN_LIMITS.starter.whiteLabel), yn(PLAN_LIMITS.growth.whiteLabel), yn(PLAN_LIMITS.pro.whiteLabel)],
  ["Scheduled report delivery", yn(PLAN_LIMITS.starter.scheduledReports), yn(PLAN_LIMITS.growth.scheduledReports), yn(PLAN_LIMITS.pro.scheduledReports)],
  ["Approvals", yn(PLAN_LIMITS.starter.approvals), yn(PLAN_LIMITS.growth.approvals), yn(PLAN_LIMITS.pro.approvals)],
  ["Ashlyn AI help", "FAQ answers", "AI answers", "AI answers"],
  ["Support", PLAN_LIMITS.starter.support, PLAN_LIMITS.growth.support, PLAN_LIMITS.pro.support],
];

export const PLAN_ORDER: PlanId[] = ["starter", "growth", "pro"];
