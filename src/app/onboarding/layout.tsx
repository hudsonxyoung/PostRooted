import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Choose a PostRooted plan",
  ...NOINDEX,
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
