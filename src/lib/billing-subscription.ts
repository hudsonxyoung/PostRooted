export function subscriptionCanReplace(input: {
  storedStatus: string;
  incomingStatus: string;
  incomingBusinessId: string | null;
  businessId: string;
  storedCreated: number;
  incomingCreated: number;
}): "replace" | "ignore" {
  const storedEnded = input.storedStatus === "canceled" || input.storedStatus === "incomplete_expired";
  const incomingPaid = input.incomingStatus === "active" || input.incomingStatus === "trialing";
  const belongs = input.incomingBusinessId === input.businessId;
  if (!storedEnded || !incomingPaid || !belongs) return "ignore";
  if (input.incomingCreated <= input.storedCreated) return "ignore";
  return "replace";
}

/** When a subscription that will not renew runs out. Null while it renews as usual. */
export function planEndsAt(subscription: {
  cancel_at?: number | null;
  cancel_at_period_end?: boolean;
  items: { data: { current_period_end?: number }[] };
}): string | null {
  const seconds = subscription.cancel_at ?? (subscription.cancel_at_period_end ? subscription.items.data[0]?.current_period_end : null);
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}
