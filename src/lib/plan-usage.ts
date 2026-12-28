import { emailCap, emailUsage } from "./email";
import { capLabel, formatBytes, postsThisMonth, storageUsed } from "./plan-guard";
import { planLimits } from "./platforms";
import { sqlOne } from "./db";

export async function workspaceUsage(businessId: string, plan: string | null, demo: boolean) {
  const limits = planLimits(plan, demo);
  const [accounts, seats, posts, storage, links, goals, contacts, emails] = await Promise.all([
    sqlOne<{ n: number }>("select count(*)::int as n from social_accounts where business_id = $1", [businessId]),
    sqlOne<{ n: number }>("select count(*)::int as n from memberships where business_id = $1 and role <> 'demo'", [businessId]),
    postsThisMonth(businessId),
    storageUsed(businessId),
    sqlOne<{ n: number }>("select count(*)::int as n from short_links where business_id = $1", [businessId]),
    sqlOne<{ n: number }>("select count(*)::int as n from conversion_goals where business_id = $1", [businessId]),
    sqlOne<{ n: number }>("select count(*)::int as n from email_contacts where business_id = $1", [businessId]),
    emailUsage(businessId),
  ]);
  return {
    limits,
    meters: [
      { label: "Connected accounts", used: String(accounts?.n ?? 0), cap: String(limits.accounts) },
      { label: "Team seats", used: String(seats?.n ?? 0), cap: String(limits.seats) },
      { label: "Scheduled posts this month", used: String(posts), cap: capLabel(limits.postsPerMonth) },
      { label: "Media storage", used: formatBytes(storage), cap: formatBytes(limits.storageBytes) },
      { label: "Tracked links", used: String(links?.n ?? 0), cap: capLabel(limits.links) },
      { label: "Conversion goals", used: String(goals?.n ?? 0), cap: capLabel(limits.goals) },
      { label: "Email contacts", used: String(contacts?.n ?? 0), cap: limits.contacts.toLocaleString() },
      { label: "Campaign emails this month", used: emails.toLocaleString(), cap: emailCap(demo ? "pro" : plan).toLocaleString() },
    ],
  };
}
