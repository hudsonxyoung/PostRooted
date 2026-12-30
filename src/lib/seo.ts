import type { Metadata } from "next";

export function siteUrl(): string {
  const configured = (process.env.SITE_URL || process.env.APP_PUBLIC_URL || "").trim().replace(/\/$/, "");
  return configured || "https://postrooted.com";
}

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const url = `${siteUrl()}${path === "/" ? "" : path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "PostRooted",
      type: "website",
      images: [{ url: `${siteUrl()}/og.jpg`, width: 1200, height: 630, alt: "PostRooted" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl()}/og.jpg`],
    },
  };
}

export const NOINDEX: Metadata = {
  robots: { index: false, follow: false },
};

export const PUBLIC_PATHS = [
  "/",
  "/pricing",
  "/integrations",
  "/features/publishing",
  "/features/analytics",
  "/features/links",
  "/features/reports",
  "/features/team",
  "/features/email",
  "/privacy",
  "/terms",
  "/data-deletion",
  "/credits",
  "/accessibility",
  "/signup",
  "/login",
];
