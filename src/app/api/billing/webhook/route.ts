import type Stripe from "stripe";
import { isPlan, planPriceId, stripeClient } from "@/lib/billing";
import { ready, sql, sqlOne } from "@/lib/db";

function planFromSubscription(subscription: Stripe.Subscription): string | null {
  const price = subscription.items.data[0]?.price?.id;
  if (!price) return null;
  for (const plan of ["starter", "growth", "pro"] as const) {
    if (planPriceId(plan) === price) return plan;
  }
  const meta = subscription.metadata?.plan;
  return meta && isPlan(meta) ? meta : null;
}

async function businessForSubscription(subscription: Stripe.Subscription) {
  const stored = await sqlOne<{ id: string; stripe_subscription_id: string | null; plan_status: string }>(
    "select id, stripe_subscription_id, plan_status from businesses where stripe_subscription_id = $1",
    [subscription.id],
  );
  if (stored) return stored;
  const businessId = subscription.metadata?.businessId;
  if (!businessId) return null;
  const pending = await sqlOne<{ id: string; stripe_subscription_id: string | null; plan_status: string }>(
    "select id, stripe_subscription_id, plan_status from businesses where id = $1",
    [businessId],
  );
  if (!pending) return null;
  if (pending.stripe_subscription_id && pending.stripe_subscription_id !== subscription.id) return null;
  return pending;
}

async function applySubscription(stripe: Stripe, subscriptionId: string) {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const business = await businessForSubscription(subscription);
  if (!business) return;
  const plan = planFromSubscription(subscription);
  const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id ?? null;
  if (subscription.status === "active" || subscription.status === "trialing") {
    await sql(
      `update businesses
       set plan = coalesce($2, plan), plan_status = $3, plan_past_due_at = null,
           stripe_subscription_id = $4, stripe_customer_id = coalesce($5, stripe_customer_id)
       where id = $1`,
      [business.id, plan, subscription.status === "trialing" ? "trialing" : "active", subscription.id, customer],
    );
    return;
  }
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    if (!["active", "trialing", "past_due"].includes(business.plan_status) && business.stripe_subscription_id) return;
    await sql(
      `update businesses
       set plan_status = 'past_due',
           plan_past_due_at = coalesce(plan_past_due_at, now()),
           stripe_subscription_id = $2
       where id = $1`,
      [business.id, subscription.id],
    );
    return;
  }
  if (subscription.status === "canceled" || subscription.status === "incomplete_expired") {
    await sql(
      `update businesses set plan_status = 'canceled', plan_past_due_at = null where id = $1 and stripe_subscription_id = $2`,
      [business.id, subscription.id],
    );
  }
}

async function activateCheckout(stripe: Stripe, session: Stripe.Checkout.Session) {
  const businessId = session.metadata?.businessId || session.client_reference_id;
  let paid = session.payment_status === "paid";
  const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!paid && subscriptionId) {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    paid = subscription.status === "active" || subscription.status === "trialing";
  }
  if (!paid || !businessId || !subscriptionId) return;
  const current = await sqlOne<{ stripe_subscription_id: string | null }>(
    "select stripe_subscription_id from businesses where id = $1",
    [businessId],
  );
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== subscriptionId) return;
  await sql(
    `update businesses set stripe_customer_id = coalesce($2, stripe_customer_id), stripe_subscription_id = $3 where id = $1`,
    [businessId, typeof session.customer === "string" ? session.customer : null, subscriptionId],
  );
  await applySubscription(stripe, subscriptionId);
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
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      await activateCheckout(stripe, event.data.object);
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      await applySubscription(stripe, event.data.object.id);
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object;
      const parentSubscription = invoice.parent?.subscription_details?.subscription;
      const subscriptionId = typeof parentSubscription === "string" ? parentSubscription : parentSubscription?.id;
      if (subscriptionId) await applySubscription(stripe, subscriptionId);
    }

    await sql("insert into stripe_events (id) values ($1) on conflict do nothing", [event.id]);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "stripe webhook failed");
    return Response.json({ error: "Could not apply the billing event." }, { status: 500 });
  }

  return Response.json({ received: true });
}
