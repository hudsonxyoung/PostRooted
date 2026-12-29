import Stripe from "stripe";
import { PLAN_LIMITS } from "./platforms";
import { capRefunds } from "./refund-cap";

export function stripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient(capRefunds(fetch)) });
}

export function planPriceId(plan: string): string | null {
  const map: Record<string, string | undefined> = {
    starter: process.env.STRIPE_PRICE_STARTER,
    growth: process.env.STRIPE_PRICE_GROWTH,
    pro: process.env.STRIPE_PRICE_PRO,
  };
  return map[plan]?.trim() || null;
}

export function isPlan(value: string): value is keyof typeof PLAN_LIMITS {
  return value === "starter" || value === "growth" || value === "pro";
}
