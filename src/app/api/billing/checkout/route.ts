import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { isPlan, planPriceId, stripeClient } from "@/lib/billing";
import { sqlOne } from "@/lib/db";
export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    if (ctx.role !== "owner" && ctx.role !== "admin") {
      return Response.json({ error: "Only owners and admins can change the plan." }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as { plan?: string } | null;
    const plan = body?.plan ?? "";
    if (!isPlan(plan)) return Response.json({ error: "Choose Starter, Growth, or Pro." }, { status: 400 });

    const stripe = stripeClient();
    const price = planPriceId(plan);
    const { appPublicUrl } = await import("@/lib/public-url");
    const origin = appPublicUrl() || new URL(request.url).origin;

    if (!stripe || !price) {
      return Response.json({ error: "Billing is not available yet." }, { status: 503 });
    }
    const billing = await sqlOne<{ stripe_customer_id: string | null; stripe_subscription_id: string | null; plan_status: string }>(
      "select stripe_customer_id, stripe_subscription_id, plan_status from businesses where id = $1",
      [ctx.business.id],
    );
    if (billing?.stripe_subscription_id && billing.plan_status !== "canceled") {
      return Response.json({ error: "This workspace already has a subscription. Manage it from Billing." }, { status: 409 });
    }
    if (billing?.stripe_customer_id) {
      const open = await stripe.checkout.sessions.list({ customer: billing.stripe_customer_id, status: "open", limit: 10 });
      for (const existing of open.data) {
        await stripe.checkout.sessions.expire(existing.id);
      }
    }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      success_url: `${origin}/app/billing?checkout=success`,
      cancel_url: `${origin}/app/billing?checkout=cancel`,
      client_reference_id: ctx.business.id,
      customer: billing?.stripe_customer_id || undefined,
      metadata: { businessId: ctx.business.id, plan },
      subscription_data: { metadata: { businessId: ctx.business.id, plan } },
    });
    return Response.json({ url: session.url });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error instanceof Error ? error.message : "checkout failed");
    return Response.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
