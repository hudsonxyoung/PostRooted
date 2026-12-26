"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function Tick() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(async () => {
      const response = await fetch("/api/tick", { method: "POST" });
      if (!response.ok) return;
      const data = await response.json();
      if (data.published > 0) router.refresh();
    }, 8000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
