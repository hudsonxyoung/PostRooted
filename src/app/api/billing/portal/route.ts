import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { stripeClient } from "@/lib/billing";
import { portalConfigurationId } from "@/lib/billing-portal";
import { sqlOne } from "@/lib/db";

async function portalUrl(request: Request) {
  const ctx = await requireBusiness();
  assertOwnerControls(ctx);
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return { error: "Only owners and admins can manage billing.", status: 403 };
  }
  const stripe = stripeClient();
  if (!stripe) return { error: "Billing is not available yet.", status: 503 };
  const billing = await sqlOne<{ stripe_customer_id: string | null }>(
    "select stripe_customer_id from businesses where id = $1",
    [ctx.business.id],
  );
  if (!billing?.stripe_customer_id) return { error: "This workspace does not have a Stripe customer yet.", status: 409 };
  const { appPublicUrl } = await import("@/lib/public-url");
  const origin = appPublicUrl() || new URL(request.url).origin;
  const session = await stripe.billingPortal.sessions.create({
    customer: billing.stripe_customer_id,
    configuration: await portalConfigurationId(stripe),
    return_url: `${origin}/app/billing`,
  });
  return { url: session.url, status: 200 };
}

export async function POST(request: Request) {
  try {
    const result = await portalUrl(request);
    if (!result.url) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ url: result.url });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not open subscription management." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const result = await portalUrl(request);
    if (!result.url) return Response.redirect(new URL(`/app/billing?notice=${encodeURIComponent(result.error ?? "Billing is not available yet.")}`, request.url));
    return Response.redirect(result.url);
  } catch {
    return Response.redirect(new URL("/login", request.url));
  }
}
