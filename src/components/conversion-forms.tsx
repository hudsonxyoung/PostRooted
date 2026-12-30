"use client";

import { plain } from "@/lib/plain";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function ConversionForms({
  goals,
  links,
  campaigns,
  readOnly,
}: {
  goals: { name: string }[];
  links: { id: string; label: string }[];
  campaigns: { id: string; name: string }[];
  readOnly: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/conversions/goals", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        kind: form.get("kind"),
        valueCents: Math.round(Number(form.get("value") || 0) * 100),
      }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? "Goal saved." : data?.error || "Could not save the goal.");
    if (response.ok) router.refresh();
  }

  async function saveManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/conversions/manual", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        goal: form.get("goal"),
        valueCents: Math.round(Number(form.get("value") || 0) * 100),
        linkId: form.get("linkId"),
        campaignId: form.get("campaignId"),
      }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? "Conversion recorded." : data?.error || "Could not record the conversion.");
    if (response.ok) router.refresh();
  }

  async function importCsv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/conversions/import", { method: "POST", body: new FormData(event.currentTarget) });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? `Imported ${data.imported} conversions.${data.skipped ? ` Skipped ${data.skipped} that were already here. If those are new sales, add an order_id column and import again.` : ""}` : data?.error || "Could not import.");
    if (response.ok) router.refresh();
  }

  if (readOnly) return <p className="text-sm text-[var(--muted)]">The demo shows sample conversions and cannot add goals or offline rows.</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={saveGoal} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="serif text-2xl">New goal</h2>
        <input name="name" required placeholder="Goal name" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <select name="kind" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
          <option value="purchase">Purchase</option>
          <option value="signup">Signup</option>
          <option value="lead">Lead form</option>
          <option value="booking">Booking</option>
          <option value="custom">Custom event</option>
        </select>
        <input name="value" type="number" min="0" step="0.01" placeholder="Optional value" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[var(--pine)] px-4 py-2 text-sm text-white">Save goal</button>
      </form>
      <form onSubmit={saveManual} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="serif text-2xl">Manual entry</h2>
        <select name="goal" required className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
          {goals.map((goal) => <option key={goal.name} value={goal.name}>{plain(goal.name)}</option>)}
        </select>
        <input name="value" type="number" min="0" step="0.01" placeholder="Value" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <select name="linkId" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
          <option value="">No link</option>
          {links.map((link) => <option key={link.id} value={link.id}>{link.label}</option>)}
        </select>
        <select name="campaignId" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
          <option value="">No email campaign</option>
          {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
        </select>
        <button type="submit" className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm">Record conversion</button>
      </form>
      <form onSubmit={importCsv} className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--card)] p-5">
        <h2 className="serif text-2xl">CSV import</h2>
        <p className="text-sm text-[var(--muted)]">Name your columns Goal, Value, Link, and Order number. Only Goal is required. Value is in dollars, and Link is the link’s name.</p>
        <input name="file" type="file" accept=".csv,text/csv" required />
        <button type="submit" className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm">Import offline conversions</button>
      </form>
      {message ? <p className="text-sm text-[var(--muted)] lg:col-span-3">{message}</p> : null}
    </div>
  );
}
