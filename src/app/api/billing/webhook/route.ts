import { stripeClient } from "@/lib/billing";
import { ready, sql } from "@/lib/db";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    return Response.json({ error: "Stripe webhook is not configured." }, { status: 501 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature." }, { status: 400 });
  const payload = await request.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }
  await ready();
  const seen = await sql("insert into stripe_events (id) values ($1) on conflict do nothing returning id", [event.id]);
  if (seen.length === 0) return Response.json({ received: true, duplicate: true });
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const businessId = session.metadata?.businessId || session.client_reference_id;
    const plan = session.metadata?.plan;
    if (businessId && (plan === "starter" || plan === "growth" || plan === "pro")) {
      await sql(
        `update businesses
         set plan = $2, plan_status = 'active', stripe_customer_id = $3, stripe_subscription_id = $4
         where id = $1`,
        [businessId, plan, typeof session.customer === "string" ? session.customer : null, typeof session.subscription === "string" ? session.subscription : null],
      );
    }
  }
  return Response.json({ received: true });
}
