import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "/login",
  "Sign in to PostRooted",
  "Sign in to your PostRooted workspace to schedule posts, review analytics, and manage campaigns.",
);

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
