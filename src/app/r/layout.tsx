import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

export const metadata: Metadata = {
  title: "PostRooted shared report",
  ...NOINDEX,
};

export default function ReportLayout({ children }: { children: React.ReactNode }) {
  return children;
}
