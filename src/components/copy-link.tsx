"use client";

import { useState } from "react";

export function CopyLink({ path, label = "Copy link" }: { path: string; label?: string }) {
  const [note, setNote] = useState("");

  async function copy() {
    const address = new URL(path, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(address);
      setNote("Copied");
    } catch {
      // Some browsers block copying, so show the address to copy by hand.
      setNote(address);
    }
  }

  return (
    <span>
      <button type="button" onClick={copy} className="underline">{label}</button>
      <span role="status" className="ml-2 break-all">{note}</span>
    </span>
  );
}
