import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { isPlan, planPriceId, stripeClient } from "@/lib/billing";
import { sql } from "@/lib/db";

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

    if (stripe && price) {
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price, quantity: 1 }],
        success_url: `${origin}/app/billing?checkout=success`,
        cancel_url: `${origin}/onboarding?checkout=cancel`,
        client_reference_id: ctx.business.id,
        metadata: { businessId: ctx.business.id, plan },
        subscription_data: { metadata: { businessId: ctx.business.id, plan } },
      });
      return Response.json({ url: session.url });
    }

    await sql("update businesses set plan = $2, plan_status = 'active' where id = $1", [ctx.business.id, plan]);
    return Response.json({ ok: true, mock: true, next: "/app/accounts" });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error instanceof Error ? error.message : "checkout failed");
    return Response.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
