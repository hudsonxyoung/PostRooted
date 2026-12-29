import type { Metadata } from "next";
import "@fontsource-variable/figtree";
import "./globals.css";


export const metadata: Metadata = {
  title: "PostRooted — social scheduling and analytics",
  description: "Plan posts, publish on schedule, and see which links turn into customers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
