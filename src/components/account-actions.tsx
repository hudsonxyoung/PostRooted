"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HoldConfirm } from "@/components/motion";

export function AccountActions({
  platform,
  connected,
  canAdd,
  live,
  configured,
  accountId,
}: {
  platform: string;
  connected: boolean;
  canAdd: boolean;
  live: boolean;
  configured: boolean;
  accountId?: string;
}) {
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
    if (data.url) {
      window.location.href = data.url;
      return;
    }
    router.refresh();
  }

  async function disconnect() {
    await fetch("/api/accounts", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ platform, accountId }),
    });
    router.refresh();
  }

  return (
    <div className="text-right">
      <div className="flex flex-col items-end gap-2">
        {canAdd ? (
          <button type="button" onClick={connect} className="rounded-full bg-[var(--pine)] px-3 py-1.5 text-sm text-white">
            {connected ? "Connect another" : live ? (configured ? "Connect account" : "Not configured") : "Connect sample account"}
          </button>
        ) : null}
        {connected ? (
          <HoldConfirm label="Hold to disconnect" confirmLabel="Disconnect this account?" onConfirm={disconnect} />
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-[var(--clay)]">{error}</p> : null}
    </div>
  );
}
