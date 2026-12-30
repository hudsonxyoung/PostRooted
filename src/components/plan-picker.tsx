"use client";

import { PLAN_LIMITS } from "@/lib/platforms";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card } from "@/components/ui";

const PLANS = [
  { id: "starter", name: "Starter", price: `$${PLAN_LIMITS.starter.price}`, detail: "Three accounts, 30 posts a month, 30-day analytics, 2,000 emails." },
  { id: "growth", name: "Growth", price: `$${PLAN_LIMITS.growth.price}`, detail: "Six platforms, cloud imports, bio page, conversions, 15,000 emails." },
  { id: "pro", name: "Pro", price: `$${PLAN_LIMITS.pro.price}`, detail: "Multiple accounts per platform, approvals, white-label reports, 50,000 emails." },
];

export function PlanPicker({ current }: { current?: string | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  async function choose(plan: string) {
    setPending(plan);
    setError("");
    const response = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ plan }),
    });
    const data = await response.json();
    setPending(null);
    if (!response.ok) {
      setError(data.error ?? "Could not start checkout.");
      return;
    }
    if (data.url) {
      window.location.assign(data.url);
      return;
    }
    router.push(data.next ?? "/app");
    router.refresh();
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {PLANS.map((plan) => (
        <Card key={plan.id} className={current === plan.id ? "ring-2 ring-[var(--pine)]" : ""}>
          <p className="text-sm text-[var(--muted)]">{plan.name}</p>
          <p className="serif mt-2 text-4xl">{plan.price}<span className="text-base text-[var(--muted)]"> a month</span></p>
          <p className="mt-3 min-h-16 text-sm leading-6 text-[var(--muted)]">{plan.detail}</p>
          <div className="mt-4">
            <Button onClick={() => choose(plan.id)} disabled={pending !== null}>
              {pending === plan.id ? "Starting…" : current === plan.id ? "Current plan" : "Choose plan"}
            </Button>
          </div>
        </Card>
      ))}
      {error ? <p className="text-sm text-[var(--clay)] md:col-span-3">{error}</p> : null}
    </div>
  );
}
