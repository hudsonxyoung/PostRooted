import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "/signup",
  "Start free with PostRooted",
  "Create a PostRooted workspace to schedule social posts, track links, and send opted-in email campaigns.",
);

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
