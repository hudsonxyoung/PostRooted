"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui";

export function TeamForm() {
  const router = useRouter();
  const [invite, setInvite] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/team", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), role: form.get("role") }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not invite.");
      return;
    }
    setInvite(data.invitePath);
    setError("");
    router.refresh();
  }

  return (
    <form className="flex flex-wrap gap-2" onSubmit={onSubmit}>
      <input name="email" type="email" required placeholder="teammate@company.com" className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm" />
      <select name="role" className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm">
        <option value="member">Member</option>
        <option value="admin">Admin</option>
      </select>
      <Button type="submit">Create invite</Button>
      {invite ? <p className="w-full text-sm">Invite link: {invite}</p> : null}
      {error ? <p className="w-full text-sm text-[var(--clay)]">{error}</p> : null}
    </form>
  );
}
