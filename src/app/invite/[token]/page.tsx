"use client";

import { useParams, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button, Card, Mark } from "@/components/ui";

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/invite/accept", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: params.token,
        name: form.get("name"),
        password: form.get("password"),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not accept the invite.");
      return;
    }
    router.push("/app");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Mark />
      <Card className="mt-6">
        <h1 className="serif text-3xl">Join the team</h1>
        <form className="mt-6 space-y-3" onSubmit={onSubmit}>
          <input name="name" required placeholder="Your name" className="w-full rounded-xl border border-[var(--line)] px-3 py-2" />
          <input name="password" type="password" minLength={8} required placeholder="Password" className="w-full rounded-xl border border-[var(--line)] px-3 py-2" />
          {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
          <Button type="submit">Accept invite</Button>
        </form>
      </Card>
    </main>
  );
}
