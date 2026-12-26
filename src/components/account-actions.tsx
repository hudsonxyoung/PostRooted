"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AccountActions({ platform, connected }: { platform: string; connected: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function connect() {
    setError("");
    const response = await fetch("/api/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ platform }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not connect.");
      return;
    }
    router.refresh();
  }

  async function disconnect() {
    await fetch("/api/accounts", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ platform }),
    });
    router.refresh();
  }

  return (
    <div className="text-right">
      {connected ? (
        <button type="button" onClick={disconnect} className="text-sm text-[var(--muted)]">Disconnect</button>
      ) : (
        <button type="button" onClick={connect} className="rounded-full bg-[var(--pine)] px-3 py-1.5 text-sm text-white">Connect sample account</button>
      )}
      {error ? <p className="mt-1 text-xs text-[var(--clay)]">{error}</p> : null}
    </div>
  );
}
