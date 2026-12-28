"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function EmailSettingsForm({
  address,
  fromName,
  domain,
  readOnly,
}: {
  address: string;
  fromName: string;
  domain: string;
  readOnly: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement> | null, action?: "refresh") {
    event?.preventDefault();
    if (!formRef.current) return;
    const form = new FormData(formRef.current);
    const response = await fetch("/api/email/domain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        address: form.get("address"),
        fromName: form.get("fromName"),
        domain: form.get("domain"),
        action,
      }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? "Saved." : data?.error || "Could not save.");
    if (response.ok) router.refresh();
  }

  if (readOnly) return <p className="text-sm text-[var(--muted)]">The demo shows sample DNS records and cannot change sender settings.</p>;

  return (
    <form ref={formRef} onSubmit={(event) => void submit(event)} className="space-y-3">
      <input name="fromName" defaultValue={fromName} placeholder="From name" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
      <textarea name="address" defaultValue={address} required placeholder="Physical mailing address" rows={3} className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
      <input name="domain" defaultValue={domain} placeholder="Sending domain" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="rounded-full bg-[var(--pine)] px-4 py-2 text-sm text-white">Save sender</button>
        <button type="button" onClick={() => void submit(null, "refresh")} className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">
          Check DNS
        </button>
      </div>
      {message ? <p className="text-sm text-[var(--muted)]">{message}</p> : null}
    </form>
  );
}
