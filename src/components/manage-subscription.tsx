"use client";

import { useState } from "react";

export function ManageSubscription() {
  const [error, setError] = useState("");

  async function openPortal() {
    setError("");
    const response = await fetch("/api/billing/portal", { method: "POST" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Billing is not available yet.");
      return;
    }
    if (data.url) window.location.assign(data.url);
  }

  return (
    <div>
      <button type="button" onClick={() => void openPortal()} className="rounded-full bg-[var(--pine)] px-4 py-2 text-sm text-white">
        Manage subscription
      </button>
      {error ? <p className="mt-2 text-sm text-[var(--clay)]">{error}</p> : null}
    </div>
  );
}
