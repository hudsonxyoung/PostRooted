"use client";

import { FormEvent, useState } from "react";
import { ProgressButton, SkeletonHandoff } from "@/components/motion";
import { Card, Mark } from "@/components/ui";

export function DemoShopForm({ conversionKey }: { conversionKey: string }) {
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (window.localStorage.getItem("postrooted_consent") !== "accepted") {
      setMessage("Conversion tracking stays off until optional cookies are accepted.");
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const clickId = params.get("pr_click") ?? params.get("sprout_click");
    const response = await fetch("/api/conversions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        key: conversionKey,
        goal: "order",
        clickId,
        valueCents: 1450,
      }),
    });
    setMessage(response.ok ? "Conversion recorded. Check the funnel on the analytics page." : "Could not record the conversion.");
  }

  return (
    <SkeletonHandoff>
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <Mark />
      <Card className="mt-6">
        <h1 className="serif text-3xl">Harbor & Pine order</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          This sample checkout stands in for a business website. Open it from a tracked link so the conversion can be tied to that click.
        </p>
        <form className="mt-6" onSubmit={onSubmit}>
          <ProgressButton type="submit">Place sample order</ProgressButton>
        </form>
        {message ? <p className="mt-4 text-sm">{message}</p> : null}
      </Card>
    </main>
    </SkeletonHandoff>
  );
}
