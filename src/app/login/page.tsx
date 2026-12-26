"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button, Card, Mark } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not sign in.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  async function openDemo() {
    setPending(true);
    const response = await fetch("/api/auth/demo", { method: "POST" });
    setPending(false);
    if (!response.ok) {
      setError("Demo account is not ready yet.");
      return;
    }
    router.push("/app");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Link href="/"><Mark /></Link>
      <Card className="mt-8">
        <h1 className="serif text-3xl">Sign in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Demo: maya@harborandpine.example / harbor-demo</p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm">
            Email
            <input name="email" type="email" required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
          </label>
          <label className="block text-sm">
            Password
            <input name="password" type="password" required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
          </label>
          {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
          <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
        </form>
        <button type="button" onClick={openDemo} className="mt-4 text-sm text-[var(--pine)]" disabled={pending}>
          Open the Harbor & Pine demo
        </button>
        <p className="mt-6 text-sm text-[var(--muted)]">
          New here? <Link href="/signup" className="text-[var(--ink)] underline">Create a business</Link>
        </p>
      </Card>
    </main>
  );
}
