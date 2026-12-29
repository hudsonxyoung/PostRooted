// Every Stripe call passes through here, so no code path, AI or not, can refund more than this at once.
export const MAX_REFUND_CENTS = 250_00;

const REFUND = /^\/v1\/(refunds|charges\/[^/]+\/refunds?)\/?$/;
// Credit notes can also pay money back, and nothing here uses them.
const CREDIT_NOTE = /^\/v1\/credit_notes\/?$/;

/** Returns why a Stripe request must not be sent, or null when it may go. */
export function refundProblem(method: string, url: string, body: unknown): string | null {
  if (method.toUpperCase() !== "POST") return null;
  const path = new URL(url).pathname;
  if (CREDIT_NOTE.test(path)) return "Credit notes are turned off in PostRooted.";
  if (!REFUND.test(path)) return null;
  const amounts = typeof body === "string" ? new URLSearchParams(body).getAll("amount") : [];
  // Stripe refunds the whole payment when no amount is given, so the amount is required.
  if (amounts.length !== 1 || !/^[1-9]\d*$/.test(amounts[0])) return "A refund needs one exact amount.";
  if (Number(amounts[0]) > MAX_REFUND_CENTS) return `Refunds are limited to $${MAX_REFUND_CENTS / 100}.`;
  return null;
}

/** Wraps fetch so a blocked refund gets a Stripe-style error and never leaves the server. */
export function capRefunds(send: typeof fetch): typeof fetch {
  return async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const problem = refundProblem(method, url, init?.body);
    if (!problem) return send(input, init);
    console.error("refund blocked", problem);
    return Response.json({ error: { type: "invalid_request_error", message: problem } }, { status: 400 });
  };
}
