"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function ConfirmContactForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");

  async function confirm() {
    const response = await fetch("/api/email/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await response.json();
    setMessage(response.ok ? "Subscription confirmed." : data.error ?? "Could not confirm that link.");
  }

  return (
    <div className="mt-6">
      <Button onClick={confirm} disabled={!token}>Confirm subscription</Button>
      {message ? <p className="mt-4 text-sm">{message}</p> : null}
    </div>
  );
}
