import type Stripe from "stripe";
import { planPriceId } from "./billing";

const CONFIG_KEY = "postrooted";

async function portalProducts(stripe: Stripe) {
  const priceIds = ["starter", "growth", "pro"].map((plan) => planPriceId(plan)).filter((id): id is string => Boolean(id));
  const grouped = new Map<string, string[]>();
  for (const priceId of priceIds) {
    const price = await stripe.prices.retrieve(priceId);
    const product = typeof price.product === "string" ? price.product : price.product.id;
    grouped.set(product, [...(grouped.get(product) ?? []), price.id]);
  }
  return [...grouped.entries()].map(([product, prices]) => ({ product, prices }));
}

function sameProducts(
  current: { product: string; prices: string[] }[] | undefined,
  next: { product: string; prices: string[] }[],
) {
  const left = JSON.stringify((current ?? []).map((item) => ({ product: item.product, prices: [...item.prices].sort() })).sort((a, b) => a.product.localeCompare(b.product)));
  const right = JSON.stringify(next.map((item) => ({ product: item.product, prices: [...item.prices].sort() })).sort((a, b) => a.product.localeCompare(b.product)));
  return left === right;
}

export async function portalConfigurationId(stripe: Stripe): Promise<string> {
  const products = await portalProducts(stripe);
  const configured = process.env.STRIPE_PORTAL_CONFIGURATION_ID?.trim();
  const listed = configured
    ? [await stripe.billingPortal.configurations.retrieve(configured)]
    : (await stripe.billingPortal.configurations.list({ limit: 100 })).data.filter((item) => item.metadata?.postrooted === CONFIG_KEY);
  const existing = listed[0];
  const features = {
    customer_update: { enabled: true, allowed_updates: ["email", "address"] as ("email" | "address")[] },
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: "at_period_end" as const },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"] as "price"[],
      proration_behavior: "create_prorations" as const,
      products,
    },
  };
  if (!existing) {
    const created = await stripe.billingPortal.configurations.create({
      business_profile: { headline: "Manage your PostRooted subscription" },
      features,
      metadata: { postrooted: CONFIG_KEY },
    });
    return created.id;
  }
  if (!sameProducts(existing.features.subscription_update?.products ?? undefined, products) || !existing.features.subscription_update?.enabled) {
    await stripe.billingPortal.configurations.update(existing.id, { features });
  }
  return existing.id;
}
