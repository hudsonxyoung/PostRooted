"use client";

import { useRouter } from "next/navigation";
import { HoldConfirm } from "@/components/motion";

export function RemoveContact({ id, email }: { id: string; email: string }) {
  const router = useRouter();
  return (
    <HoldConfirm
      label="Hold to remove"
      confirmLabel={`Remove ${email}?`}
      onConfirm={async () => {
        await fetch("/api/email/contacts", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
        router.refresh();
      }}
    />
  );
}

export function RemoveList({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  return (
    <HoldConfirm
      label="Hold to remove list"
      confirmLabel={`Remove the ${name} list?`}
      onConfirm={async () => {
        await fetch("/api/email/lists", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
        router.refresh();
      }}
    />
  );
}
