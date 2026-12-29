"use client";

import { useRouter } from "next/navigation";

export function ApprovePost({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="rounded-full bg-[var(--pine)] px-3 py-1 text-xs text-white"
      onClick={async () => {
        await fetch("/api/posts/approve", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id }),
        });
        router.refresh();
      }}
    >
      Approve
    </button>
  );
}
