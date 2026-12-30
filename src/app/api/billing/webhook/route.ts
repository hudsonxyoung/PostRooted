import type Stripe from "stripe";
import { isPlan, planPriceId, stripeClient } from "@/lib/billing";
import { planEndsAt, subscriptionCanReplace } from "@/lib/billing-subscription";
import { ready, sql, sqlOne } from "@/lib/db";

type ApplyResult = "applied" | "ignored" | "retry";

function planFromSubscription(subscription: Stripe.Subscription): string | null {
  const price = subscription.items.data[0]?.price?.id;
  if (!price) return null;
  for (const plan of ["starter", "growth", "pro"] as const) {
    if (planPriceId(plan) === price) return plan;
  }
  const meta = subscription.metadata?.plan;
  return meta && isPlan(meta) ? meta : null;
}

function customerId(subscription: Stripe.Subscription): string | null {
  return typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id ?? null;
}

async function writeSubscription(businessId: string, subscription: Stripe.Subscription, expectedId: string | null) {
  const plan = planFromSubscription(subscription);
  if (subscription.status === "active" || subscription.status === "trialing") {
    const updated = await sql<{ id: string }>(
      `update businesses
       set plan = coalesce($2, plan), plan_status = $3, plan_past_due_at = null,
           stripe_subscription_id = $4, stripe_customer_id = coalesce($5, stripe_customer_id),
           plan_ends_at = $7
       where id = $1 and stripe_subscription_id is not distinct from $6
       returning id`,
      [businessId, plan, subscription.status === "trialing" ? "trialing" : "active", subscription.id, customerId(subscription), expectedId, planEndsAt(subscription)],
    );
    return updated.length > 0;
  }
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    const updated = await sql<{ id: string }>(
      `update businesses
       set plan_status = 'past_due',
           plan_past_due_at = coalesce(plan_past_due_at, now()),
           stripe_subscription_id = $2
       where id = $1 and stripe_subscription_id is not distinct from $3
         and plan_status in ('active', 'trialing', 'past_due')
       returning id`,
      [businessId, subscription.id, expectedId],
    );
    return updated.length > 0;
  }
  if (subscription.status === "canceled" || subscription.status === "incomplete_expired") {
    const updated = await sql<{ id: string }>(
      `update businesses set plan_status = 'canceled', plan_past_due_at = null, plan_ends_at = null
       where id = $1 and stripe_subscription_id is not distinct from $2
       returning id`,
      [businessId, expectedId],
    );
    return updated.length > 0;
  }
  return false;
}

async function applySubscription(stripe: Stripe, subscriptionId: string): Promise<ApplyResult> {
  const incoming = await stripe.subscriptions.retrieve(subscriptionId);
  const businessId = incoming.metadata?.businessId;
  const stored = await sqlOne<{ id: string; stripe_subscription_id: string | null; plan_status: string }>(
    businessId
      ? "select id, stripe_subscription_id, plan_status from businesses where id = $1"
      : "select id, stripe_subscription_id, plan_status from businesses where stripe_subscription_id = $1",
    [businessId || incoming.id],
  );
  if (!stored) return businessId ? "retry" : "ignored";

  if (!stored.stripe_subscription_id || stored.stripe_subscription_id === incoming.id) {
    const wrote = await writeSubscription(stored.id, incoming, stored.stripe_subscription_id);
    return wrote || incoming.status === "paused" ? "applied" : "ignored";
  }

  const current = await stripe.subscriptions.retrieve(stored.stripe_subscription_id);
  const decision = subscriptionCanReplace({
    storedStatus: current.status,
    incomingStatus: incoming.status,
    incomingBusinessId: incoming.metadata?.businessId ?? null,
    businessId: stored.id,
    storedCreated: current.created,
    incomingCreated: incoming.created,
  });
  if (decision === "ignore") return "ignored";
  const wrote = await writeSubscription(stored.id, incoming, stored.stripe_subscription_id);
  return wrote ? "applied" : "retry";
}

async function activateCheckout(stripe: Stripe, session: Stripe.Checkout.Session): Promise<ApplyResult> {
  const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!subscriptionId) return session.payment_status === "paid" ? "retry" : "ignored";
  return applySubscription(stripe, subscriptionId);
}

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    return Response.json({ error: "Stripe webhook is not configured." }, { status: 501 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature." }, { status: 400 });
  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }
  await ready();
  const seen = await sqlOne<{ id: string }>("select id from stripe_events where id = $1", [event.id]);
  if (seen) return Response.json({ received: true, duplicate: true });

  try {
    let result: ApplyResult = "applied";
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      result = await activateCheckout(stripe, event.data.object);
    } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      result = await applySubscription(stripe, event.data.object.id);
    } else if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object;
      const parentSubscription = invoice.parent?.subscription_details?.subscription;
      const subscriptionId = typeof parentSubscription === "string" ? parentSubscription : parentSubscription?.id;
      result = subscriptionId ? await applySubscription(stripe, subscriptionId) : "ignored";
    }
    if (result === "retry") {
      return Response.json({ error: "Billing event is not ready to apply." }, { status: 500 });
    }
    await sql("insert into stripe_events (id) values ($1) on conflict do nothing", [event.id]);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "stripe webhook failed");
    return Response.json({ error: "Could not apply the billing event." }, { status: 500 });
  }

  return Response.json({ received: true });
}
