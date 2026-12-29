import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "PostRooted demo shop",
  ...NOINDEX,
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
