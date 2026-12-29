"use client";

import { useSyncExternalStore } from "react";
import { ToggleSquash } from "@/components/motion";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("postrooted-display", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("postrooted-display", onStoreChange);
  };
}

function compactSnapshot() {
  return window.localStorage.getItem("postrooted_compact_cards") === "1";
}

function likesSnapshot() {
  return window.localStorage.getItem("postrooted_show_likes") !== "0";
}

export function SettingsSwitches() {
  const compact = useSyncExternalStore(subscribe, compactSnapshot, () => false);
  const likes = useSyncExternalStore(subscribe, likesSnapshot, () => true);

  function write(key: string, value: boolean) {
    window.localStorage.setItem(key, value ? "1" : "0");
    window.dispatchEvent(new Event("postrooted-display"));
  }

  return (
    <div className="mt-4 space-y-3">
      <ToggleSquash label="Compact post cards" checked={compact} onChange={(value) => write("postrooted_compact_cards", value)} />
      <ToggleSquash label="Show like hearts on previews" checked={likes} onChange={(value) => write("postrooted_show_likes", value)} />
    </div>
  );
}
