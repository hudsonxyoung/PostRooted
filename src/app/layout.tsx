import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import { pageMetadata, siteUrl } from "@/lib/seo";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
});

const home = pageMetadata(
  "/",
  "PostRooted | Social Media Scheduling, Analytics & Link Tracking for Businesses",
  "PostRooted helps shops and local teams schedule social posts, read analytics, and see which links become customers.",
);

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  ...home,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION?.trim()
    ? { google: process.env.GOOGLE_SITE_VERIFICATION.trim() }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${serif.variable} antialiased`}>
        <a className="skip-link" href="#content">Skip to content</a>
        <div id="content">{children}</div>
        <CookieConsent />
      </body>
    </html>
  );
}
