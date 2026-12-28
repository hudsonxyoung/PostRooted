import { redirect } from "next/navigation";
import { PlanPicker } from "@/components/plan-picker";
import { Mark } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export default async function OnboardingPage() {
  let businessName = "";
  try {
    const ctx = await requireBusiness();
    if (ctx.business.plan_status === "active") redirect("/app");
    businessName = ctx.business.name;
    if (ctx.role !== "owner" && ctx.role !== "admin") {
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
  } catch {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Mark />
      <h1 className="serif mt-8 text-4xl">Choose a plan for {businessName}</h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Prices are placeholders. If Stripe test keys are set, checkout opens in Stripe. Otherwise PostRooted activates the plan immediately so you can keep going.
      </p>
      <div className="mt-8">
        <PlanPicker />
      </div>
    </main>
  );
}
