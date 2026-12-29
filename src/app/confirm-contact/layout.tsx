import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Confirm a PostRooted subscription",
  ...NOINDEX,
};

export default function ConfirmLayout({ children }: { children: React.ReactNode }) {
  return children;
}
