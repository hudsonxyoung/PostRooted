"use client";

import { useRouter } from "next/navigation";
import { HoldConfirm } from "@/components/motion";

export function DeletePost({ id }: { id: string }) {
  const router = useRouter();
  return (
    <HoldConfirm
      label="Hold to delete"
      confirmLabel="Delete this post?"
      onConfirm={async () => {
        await fetch("/api/posts", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
        router.refresh();
      }}
    />
  );
}
