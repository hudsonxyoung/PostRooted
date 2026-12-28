import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Join a PostRooted team",
  ...NOINDEX,
};

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
