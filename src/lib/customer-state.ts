export type CustomerKind = "paying" | "trial" | "late" | "leaving" | "left" | "free" | "none";

export const KIND_LABEL: Record<CustomerKind, string> = {
  paying: "Paying",
  trial: "On trial",
  late: "Payment failed",
  leaving: "Leaving",
  left: "Left",
  free: "Free access",
  none: "No plan yet",
};

export type BillingState = { plan_status: string; subscribed: boolean; plan_ends_at: string | Date | null };

/** Only a business with a Stripe subscription can count as paying. */
export function customerKind(row: BillingState): CustomerKind {
  if (row.plan_status === "canceled") return "left";
  if (row.plan_status === "past_due") return "late";
  if (row.plan_status !== "active" && row.plan_status !== "trialing") return "none";
  if (!row.subscribed) return "free";
  if (row.plan_ends_at) return "leaving";
  return row.plan_status === "trialing" ? "trial" : "paying";
}

/** Plan prices per month. Trials are left out, and failed payments are counted on their own. */
export function monthlyRevenue(rows: (BillingState & { price: number })[]): { current: number; late: number } {
  const total = { current: 0, late: 0 };
  for (const row of rows) {
    const kind = customerKind(row);
    if (kind === "paying" || (kind === "leaving" && row.plan_status === "active")) total.current += row.price;
    if (kind === "late" && row.subscribed) total.late += row.price;
  }
  return total;
}
