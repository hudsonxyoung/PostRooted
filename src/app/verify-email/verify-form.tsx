"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function VerifyEmailForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");

  async function verify() {
    const response = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await response.json();
    setMessage(response.ok ? "Email verified. You can use the workspace features now." : data.error ?? "Could not verify that link.");
  }

  return (
    <div className="mt-6">
      <Button onClick={verify} disabled={!token}>Verify email</Button>
      {message ? <p className="mt-4 text-sm">{message}</p> : null}
    </div>
  );
}
