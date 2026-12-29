import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Verify your PostRooted email",
  ...NOINDEX,
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
