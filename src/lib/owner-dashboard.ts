import { customerKind, monthlyRevenue, type CustomerKind } from "./customer-state";
import { sql, sqlOne } from "./db";
import { PAST_DUE_GRACE_MS } from "./plan-access";
import { planLimits } from "./platforms";

type Row = {
  id: string;
  name: string;
  email: string | null;
  plan: string | null;
  plan_status: string;
  subscribed: boolean;
  plan_past_due_at: string | null;
  plan_ends_at: string | null;
  created_at: string;
  accounts: number;
  last_post: string | null;
};

export type Customer = Row & { kind: CustomerKind; planLabel: string; price: number; accessEnds: Date | null };
export type OwnerQuestion = { id: string; question: string; reply_email: string | null; reply_verified: boolean; created_at: string };

/** Everything on the owner's dashboard. Callers must check isSiteOwner first. */
export async function loadOwnerDashboard() {
  const owner = process.env.OWNER_EMAIL?.trim().toLowerCase() ?? "";
  const [rows, questions, waiting] = await Promise.all([
    // The sample shop and the owner's own workspace are not customers.
    sql<Row>(
      `select b.id, b.name, o.email, b.plan, b.plan_status, b.stripe_subscription_id is not null as subscribed,
              b.plan_past_due_at, b.plan_ends_at, b.created_at,
              (select count(*)::int from social_accounts a where a.business_id = b.id) as accounts,
              (select max(p.published_at) from posts p where p.business_id = b.id) as last_post
       from businesses b
       left join lateral (
         select u.email from memberships m join users u on u.id = m.user_id
         where m.business_id = b.id and m.role = 'owner' order by m.created_at limit 1
       ) o on true
       where not b.is_demo and lower(coalesce(o.email, '')) <> $1
       order by b.created_at desc`,
      [owner],
    ),
    sql<OwnerQuestion>(
      `select id, question, reply_email, reply_verified, created_at from owner_requests
       where created_at > now() - interval '30 days' order by created_at desc limit 10`,
    ),
    sqlOne<{ n: number }>("select count(*)::int as n from waitlist"),
  ]);

  const customers: Customer[] = rows.map((row) => {
    const plan = row.plan ? planLimits(row.plan) : null;
    return {
      ...row,
      kind: customerKind(row),
      planLabel: plan?.label ?? "None",
      price: plan?.price ?? 0,
      accessEnds: row.plan_past_due_at ? new Date(new Date(row.plan_past_due_at).getTime() + PAST_DUE_GRACE_MS) : null,
    };
  });
  const weekAgo = Date.now() - 7 * 86400000;
  return {
    customers,
    questions,
    waitlist: waiting?.n ?? 0,
    revenue: monthlyRevenue(customers),
    paying: customers.filter((row) => row.subscribed && (row.kind === "paying" || (row.kind === "leaving" && row.plan_status === "active"))).length,
    newThisWeek: customers.filter((row) => new Date(row.created_at).getTime() > weekAgo).length,
    atRisk: customers.filter((row) => row.kind === "late" || row.kind === "leaving"),
  };
}
