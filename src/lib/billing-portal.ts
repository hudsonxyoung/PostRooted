import type Stripe from "stripe";

export async function portalConfigurationId(stripe: Stripe): Promise<string> {
  const existing = await stripe.billingPortal.configurations.list({ limit: 10, active: true });
  const ready = existing.data.find((item) =>
    item.features.subscription_update?.enabled &&
    item.features.subscription_cancel?.enabled &&
    item.features.payment_method_update?.enabled,
  );
  if (ready) return ready.id;
  const created = await stripe.billingPortal.configurations.create({
    business_profile: { headline: "Manage your PostRooted subscription" },
    features: {
      customer_update: { enabled: true, allowed_updates: ["email", "address"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price"],
        proration_behavior: "create_prorations",
      },
    },
  });
  return created.id;
}
