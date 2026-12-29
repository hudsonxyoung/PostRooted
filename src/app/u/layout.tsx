import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Unsubscribe from PostRooted email",
  ...NOINDEX,
};

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
