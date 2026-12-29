"use client";

import { useSyncExternalStore } from "react";

const KEY = "postrooted_consent";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("postrooted-consent", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("postrooted-consent", onStoreChange);
  };
}

function snapshot() {
  return window.localStorage.getItem(KEY);
}

export function CookieConsent() {
  const choice = useSyncExternalStore(subscribe, snapshot, () => "pending");

  if (choice === "accepted" || choice === "rejected" || choice === "pending") return null;

  function save(value: "accepted" | "rejected") {
    window.localStorage.setItem(KEY, value);
    document.cookie = `postrooted_consent=${value}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    window.dispatchEvent(new Event("postrooted-consent"));
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg" role="dialog" aria-label="Cookie consent">
      <p className="text-sm leading-6">
        PostRooted uses essential sign-in cookies. Optional help and conversion tracking stay off until you accept. See the draft privacy policy.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="rounded-full bg-[var(--pine)] px-4 py-2 text-sm text-white" onClick={() => save("accepted")}>
          Accept optional cookies
        </button>
        <button type="button" className="rounded-full border border-[var(--line)] px-4 py-2 text-sm" onClick={() => save("rejected")}>
          Reject optional cookies
        </button>
      </div>
    </div>
  );
}
