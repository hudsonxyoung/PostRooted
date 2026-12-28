export type IntegrationCategory = "social" | "media" | "email" | "conversions";
export type IntegrationStatus = "available" | "coming_soon";

export type Integration = {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  status: IntegrationStatus;
  logo: string;
};

export const INTEGRATION_CATEGORIES: { id: IntegrationCategory; label: string }[] = [
  { id: "social", label: "Social networks" },
  { id: "media", label: "Media sources" },
  { id: "email", label: "Email" },
  { id: "conversions", label: "Conversions and billing" },
];

// To add an integration, append one object here. Give it a unique id, a category
// from INTEGRATION_CATEGORIES, a one-line description, status "available" or
// "coming_soon", and a logo key that IntegrationLogo already draws. The
// /integrations page, homepage platform strip, and Ashlyn all read this list.
export const INTEGRATIONS: Integration[] = [
  {
    id: "instagram",
    name: "Instagram",
    category: "social",
    description: "Schedule photo, carousel, and reel posts, then read reach and engagement.",
    status: "available",
    logo: "instagram",
  },
  {
    id: "facebook",
    name: "Facebook",
    category: "social",
    description: "Publish Page posts from the same calendar and track the clicks that follow.",
    status: "available",
    logo: "facebook",
  },
  {
    id: "tiktok",
    name: "TikTok",
    category: "social",
    description: "Queue short videos and review how each clip performed.",
    status: "available",
    logo: "tiktok",
  },
  {
    id: "google",
    name: "Google Business Profile",
    category: "social",
    description: "Post updates to the business listing alongside the other channels.",
    status: "available",
    logo: "google",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    category: "social",
    description: "Schedule company updates and keep them on the shared calendar.",
    status: "available",
    logo: "linkedin",
  },
  {
    id: "x",
    name: "X",
    category: "social",
    description: "Publish short posts and include them in the weekly report.",
    status: "available",
    logo: "x",
  },
  {
    id: "google-photos",
    name: "Google Photos",
    category: "media",
    description: "Import photos and videos from a Google Photos picker into the media library.",
    status: "available",
    logo: "google-photos",
  },
  {
    id: "google-drive",
    name: "Google Drive",
    category: "media",
    description: "Pick photos and videos from Drive without downloading them first.",
    status: "available",
    logo: "google-drive",
  },
  {
    id: "dropbox",
    name: "Dropbox",
    category: "media",
    description: "Choose Dropbox files and copy them into the workspace library.",
    status: "available",
    logo: "dropbox",
  },
  {
    id: "camera-roll",
    name: "iCloud / Camera roll",
    category: "media",
    description: "Upload from this device. On iPhone, iPad, and Mac that opens the Photos library.",
    status: "available",
    logo: "camera-roll",
  },
  {
    id: "resend",
    name: "Resend",
    category: "email",
    description: "Send opted-in campaigns and record opens, clicks, bounces, and unsubscribes.",
    status: "available",
    logo: "resend",
  },
  {
    id: "conversion-pixel",
    name: "Conversion pixel",
    category: "conversions",
    description: "Record a goal from a page view after someone arrives with a tracked click.",
    status: "available",
    logo: "pixel",
  },
  {
    id: "conversion-webhook",
    name: "Conversion webhook",
    category: "conversions",
    description: "Let a server post the same goal, click id, and value after a purchase or form.",
    status: "available",
    logo: "webhook",
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "conversions",
    description: "Start a subscription checkout when Stripe keys are configured.",
    status: "available",
    logo: "stripe",
  },
];

export function integrationsIn(category: IntegrationCategory): Integration[] {
  return INTEGRATIONS.filter((item) => item.category === category);
}

export function socialIntegrations(): Integration[] {
  return integrationsIn("social");
}
