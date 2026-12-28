import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "PostRooted bio page",
  ...NOINDEX,
};

export default function BioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
