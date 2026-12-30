"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SkeletonHandoff } from "@/components/motion";

/** Plays the left-to-right reveal each time someone opens a page or a calendar list. */
export function PageReveal({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const show = useSearchParams().get("show") ?? "";
  return <SkeletonHandoff playKey={`${pathname}?${show}`}>{children}</SkeletonHandoff>;
}
