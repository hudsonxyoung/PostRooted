"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";

export function OAuthSelectForm({
  pending,
  choices,
}: {
  pending: string;
  choices: { externalId: string; name: string; handle: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function choose(externalId: string) {
    const response = await fetch("/api/oauth/select", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pending, externalId }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not save that account.");
      return;
    }
    router.push(data.next ?? "/app/accounts");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {choices.map((choice) => (
        <div key={choice.externalId} className="flex items-center justify-between gap-3">
          <p className="text-sm">{choice.name} · @{choice.handle}</p>
          <Button onClick={() => choose(choice.externalId)}>Use this account</Button>
        </div>
      ))}
      {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
    </div>
  );
}
