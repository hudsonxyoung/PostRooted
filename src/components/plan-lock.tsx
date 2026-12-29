import Link from "next/link";

export function PlanLock({ feature, plan }: { feature: string; plan: string }) {
  return (
    <div className="rounded-md border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-sm">
      <span className="mr-2 rounded-sm bg-white px-2 py-0.5 text-[10px] text-[var(--muted)]">Locked</span>
      {feature} is not on {plan}. <Link href="/app/billing" className="text-[var(--pine)] underline">Upgrade</Link>
    </div>
  );
}

export function UsageMeter({ label, used, cap }: { label: string; used: string; cap: string }) {
  return (
    <div className="rounded-md border border-[var(--line)] bg-white px-4 py-3">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-sm">{used} of {cap}</p>
    </div>
  );
}
