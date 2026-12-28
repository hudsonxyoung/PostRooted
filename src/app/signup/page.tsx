"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { SiteFooter } from "@/components/site-footer";
import { Button, Card, Mark } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        business: form.get("business"),
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not create the account.");
      return;
    }
    router.push(data.next ?? "/onboarding");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <Link href="/"><Mark /></Link>
      <Card className="mt-8">
        <h1 className="serif text-3xl">Create your business</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">You will choose a plan on the next screen. Stripe test mode is used when keys are configured.</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm">Your name<input name="name" required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" /></label>
          <label className="block text-sm">Business name<input name="business" required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" /></label>
          <label className="block text-sm">Email<input name="email" type="email" required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" /></label>
          <label className="block text-sm">Password<input name="password" type="password" minLength={8} required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" /></label>
          {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
          <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Continue"}</Button>
        </form>
      </Card>
      <SiteFooter />
    </main>
  );
}
