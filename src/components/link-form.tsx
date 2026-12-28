"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui";

export function LinkForm({ allowBio = true }: { allowBio?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        label: form.get("label"),
        destination: form.get("destination"),
        addToBio: form.get("addToBio") === "on",
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not create the link.");
      return;
    }
    event.currentTarget.reset();
    router.refresh();
  }

  return (
    <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto]" onSubmit={onSubmit}>
      <input name="label" required placeholder="Label" className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm" />
      <input name="destination" required type="url" placeholder="https://" className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm" />
      {allowBio ? <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="addToBio" /> Add to bio</label> : <span />}
      <Button type="submit">Create link</Button>
      {error ? <p className="text-sm text-[var(--clay)] md:col-span-4">{error}</p> : null}
    </form>
  );
}

export function BioForm({ headline, bio }: { headline: string; bio: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/bio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ headline: form.get("headline"), bio: form.get("bio") }),
    });
    setMessage(response.ok ? "Saved." : "Could not save.");
    router.refresh();
  }

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <input name="headline" defaultValue={headline} className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm" />
      <textarea name="bio" defaultValue={bio} rows={3} className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm" />
      <Button type="submit">Save bio page</Button>
      {message ? <p className="text-sm text-[var(--muted)]">{message}</p> : null}
    </form>
  );
}
