"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui";

const PLATFORMS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["google", "Google Business"],
  ["linkedin", "LinkedIn"],
  ["x", "X"],
] as const;

export function ComposeForm({ connected }: { connected: string[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const local = String(form.get("scheduledAt") ?? "");
    if (local) form.set("scheduledAt", new Date(local).toISOString());
    const response = await fetch("/api/posts", { method: "POST", body: form });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not schedule the post.");
      return;
    }
    router.push("/app/calendar");
    router.refresh();
  }

  const soon = new Date(Date.now() + 2 * 60 * 1000);
  const localValue = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <label className="block text-sm">
        What should this post say?
        <textarea name="brief" rows={2} className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" placeholder="Announce the Saturday cupping class and send people to the booking page." />
      </label>
      <label className="block text-sm">
        Caption
        <textarea name="caption" required rows={4} className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      <label className="block text-sm">
        Image or video
        <input name="media" type="file" accept="image/*,video/*" className="mt-1 block w-full text-sm" />
      </label>
      <fieldset>
        <legend className="text-sm">Platforms</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PLATFORMS.map(([id, label]) => (
            <label key={id} className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm">
              <input type="checkbox" name="platforms" value={id} defaultChecked={connected.includes(id)} disabled={!connected.includes(id)} />
              {label}
              {!connected.includes(id) ? <span className="text-xs text-[var(--muted)]">not connected</span> : null}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm">
        Publish at
        <input name="scheduledAt" type="datetime-local" defaultValue={localValue} required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      <label className="block text-sm">
        Tracked destination (optional)
        <input name="destination" type="url" placeholder="https://your-site.com/offer" className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Scheduling…" : "Schedule post"}</Button>
    </form>
  );
}
