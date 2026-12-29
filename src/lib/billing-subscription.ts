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
