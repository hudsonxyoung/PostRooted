"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ApprovePost({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function approve() {
    setPending(true);
    setError("");
    const response = await fetch("/api/posts/approve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => null);
    if (response?.ok) {
      router.refresh();
      return;
    }
    const data = await response?.json().catch(() => null);
    setError(data?.error ?? "Could not approve the post.");
    setPending(false);
  }

  return (
    <>
      <button
        type="button"
        className="mt-2 w-full rounded-lg bg-[var(--pine)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--pine-dark)] disabled:opacity-50"
        disabled={pending}
        onClick={approve}
      >
        {pending ? "Approving…" : "Approve"}
      </button>
      {error ? <p role="alert" className="mt-1 text-xs text-[var(--clay)]">{error}</p> : null}
    </>
  );
}
