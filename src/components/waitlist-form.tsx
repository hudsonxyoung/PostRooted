"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ProgressButton } from "@/components/motion";

const FIELD = "mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2";

export function WaitlistForm() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [joined, setJoined] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, business: form.get("business") }),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    setPending(false);
    if (response?.ok) setJoined(email);
    else setError(data?.error ?? "That didn't go through. Please try again.");
  }

  if (joined) {
    return (
      <div role="status">
        <h1 className="serif text-3xl">You&apos;re on the list.</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">We&apos;ll email <span className="break-all text-[var(--ink)]">{joined}</span> when sign-ups open.</p>
        <form action="/api/auth/demo" method="post" className="mt-5">
          <button type="submit" className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm font-medium">Look around the demo</button>
        </form>
      </div>
    );
  }
  return (
    <>
      <h1 className="serif text-3xl">Join the waitlist</h1>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">PostRooted isn&apos;t open to new businesses yet. Leave your email and we&apos;ll tell you when it is. No payment needed.</p>
      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <label className="block text-sm">Business name<input name="business" required minLength={2} maxLength={80} autoComplete="organization" className={FIELD} /></label>
        <label className="block text-sm">Email<input name="email" type="email" required maxLength={200} autoComplete="email" className={FIELD} /></label>
        {error ? <p role="alert" className="text-sm text-[var(--clay)]">{error}</p> : null}
        <ProgressButton type="submit">{pending ? "Joining…" : "Join the waitlist"}</ProgressButton>
      </form>
      <p className="mt-4 text-xs leading-5 text-[var(--muted)]">We only use this to contact you about PostRooted opening. See the <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
    </>
  );
}
