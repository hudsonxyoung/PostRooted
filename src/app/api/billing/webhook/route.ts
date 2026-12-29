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
  const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer?.id;
  return sqlOne<{ id: string }>(
    `select id from businesses
     where stripe_subscription_id = $1 or ($2::text is not null and stripe_customer_id = $2)
     limit 1`,
    [subscription.id, customer ?? null],
  );
}

async function applySubscription(subscription: Stripe.Subscription) {
  const business = await businessForSubscription(subscription);
  if (!business) return;
  const plan = planFromSubscription(subscription);
  if (subscription.status === "active" || subscription.status === "trialing") {
    await sql(
      `update businesses
       set plan = coalesce($2, plan), plan_status = $3, plan_past_due_at = null,
           stripe_subscription_id = $4
       where id = $1`,
      [business.id, plan, subscription.status === "trialing" ? "trialing" : "active", subscription.id],
    );
    return;
  }
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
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
      `update businesses set plan_status = 'canceled', plan_past_due_at = null where id = $1`,
      [business.id],
    );
  }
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
  const seen = await sql("insert into stripe_events (id) values ($1) on conflict do nothing returning id", [event.id]);
  if (seen.length === 0) return Response.json({ received: true, duplicate: true });

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const businessId = session.metadata?.businessId || session.client_reference_id;
    const plan = session.metadata?.plan;
    let paid = session.payment_status === "paid";
    if (!paid && typeof session.subscription === "string") {
      const subscription = await stripe.subscriptions.retrieve(session.subscription);
      paid = subscription.status === "active" || subscription.status === "trialing";
    }
    if (paid && businessId && plan && isPlan(plan)) {
      await sql(
        `update businesses
         set plan = $2, plan_status = 'active', plan_past_due_at = null, stripe_customer_id = $3, stripe_subscription_id = $4
         where id = $1`,
        [businessId, plan, typeof session.customer === "string" ? session.customer : null, typeof session.subscription === "string" ? session.subscription : null],
      );
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    await applySubscription(event.data.object);
  }

  if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object;
    const parentSubscription = invoice.parent?.subscription_details?.subscription;
    const subscriptionId = typeof parentSubscription === "string" ? parentSubscription : parentSubscription?.id;
    if (subscriptionId) {
      await sql(
        `update businesses
         set plan_status = 'past_due', plan_past_due_at = coalesce(plan_past_due_at, now())
         where stripe_subscription_id = $1`,
        [subscriptionId],
      );
    }
  }

  return Response.json({ received: true });
}
