import { redirect } from "next/navigation";
import { PlanPicker } from "@/components/plan-picker";
import { Mark } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export default async function OnboardingPage() {
  let businessName = "";
  let canChoose = true;
  try {
    const ctx = await requireBusiness();
    if (ctx.business.plan_status === "active") redirect("/app");
    businessName = ctx.business.name;
    canChoose = ctx.role === "owner" || ctx.role === "admin";
  } catch {
    redirect("/login");
  }

  if (!canChoose) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Mark />
        <h1 className="serif mt-8 text-4xl">Choose a plan for {businessName}</h1>
        <p className="mt-3 max-w-2xl text-[var(--muted)]">
          An owner or admin needs to choose a plan before this workspace can open.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Choose a plan for {businessName}</h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Prices are placeholders. A paid plan starts only after Stripe confirms the subscription. If billing is not configured, checkout stays unavailable. The demo workspace keeps its own Pro access.
      </p>
      <div className="mt-8">
        <PlanPicker />
      </div>
    </main>
  );
}
