import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { signupsOpen } from "@/lib/signups";

export function generateMetadata(): Metadata {
  return signupsOpen()
    ? pageMetadata("/signup", "Start free with PostRooted", "Create a PostRooted workspace to schedule social posts, track links, and send opted-in email campaigns.")
    : pageMetadata("/signup", "Join the PostRooted waitlist", "Be told when PostRooted opens: schedule social posts, track links, and send opted-in email campaigns.");
}

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
