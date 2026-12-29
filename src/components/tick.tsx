"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function Tick() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(async () => {
      const last = Number(window.localStorage.getItem("postrooted_tick_at") ?? "0");
      if (Date.now() - last < 25000) return;
      window.localStorage.setItem("postrooted_tick_at", String(Date.now()));
      const response = await fetch("/api/tick", { method: "POST" });
      if (!response.ok) return;
      const data = await response.json();
      if (data.published > 0) router.refresh();
    }, 30000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
