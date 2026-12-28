export const PLATFORMS = [
  "instagram",
  "facebook",
  "tiktok",
  "google",
  "linkedin",
  "x",
] as const;

export type PlatformId = (typeof PLATFORMS)[number];

export const PLATFORM_META: Record<
  PlatformId,
  {
    name: string;
    short: string;
    color: string;
    envPrefix: string;
    review: string;
    credentials: string[];
    docs: string;
  }
> = {
  instagram: {
    name: "Instagram",
    short: "IG",
    color: "#C13584",
    envPrefix: "INSTAGRAM",
    review: "Meta App Review for Instagram Content Publishing and Insights.",
    credentials: ["META_APP_ID", "META_APP_SECRET", "INSTAGRAM_MODE=live"],
    docs: "https://developers.facebook.com/docs/instagram-platform/content-publishing",
  },
  facebook: {
    name: "Facebook",
    short: "FB",
    color: "#1877F2",
    envPrefix: "FACEBOOK",
    review: "Meta App Review for pages_manage_posts, pages_read_engagement, and Page tokens.",
    credentials: ["META_APP_ID", "META_APP_SECRET", "FACEBOOK_MODE=live"],
    docs: "https://developers.facebook.com/docs/pages-api/posts",
  },
  tiktok: {
    name: "TikTok",
    short: "TT",
    color: "#111111",
    envPrefix: "TIKTOK",
    review: "TikTok Content Posting API audit, including Direct Post and video.publish.",
    credentials: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_MODE=live"],
    docs: "https://developers.tiktok.com/doc/content-posting-api-get-started",
  },
  google: {
    name: "Google Business Profile",
    short: "GB",
    color: "#4285F4",
    envPrefix: "GOOGLE",
    review: "Google Business Profile API access request and OAuth consent for business.manage.",
    credentials: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_MODE=live"],
    docs: "https://developers.google.com/my-business/content/posts-data",
  },
  linkedin: {
    name: "LinkedIn",
    short: "IN",
    color: "#0A66C2",
    envPrefix: "LINKEDIN",
    review: "LinkedIn Community Management API approval for w_organization_social and r_organization_social.",
    credentials: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "LINKEDIN_MODE=live"],
    docs: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api",
  },
  x: {
    name: "X",
    short: "X",
    color: "#111111",
    envPrefix: "X",
    review: "X developer project with elevated access for posting and reading post metrics.",
    credentials: ["X_CLIENT_ID", "X_CLIENT_SECRET", "X_MODE=live"],
    docs: "https://docs.x.com/x-api/posts/create-post",
  },
};

export function isPlatform(value: string): value is PlatformId {
  return (PLATFORMS as readonly string[]).includes(value);
}

function envFlag(name: string): string {
  return (process.env[name] ?? "").trim().toLowerCase();
}

export function requestedMode(platform: PlatformId): "mock" | "live" {
  const specific = envFlag(`${PLATFORM_META[platform].envPrefix}_MODE`);
  if (specific === "live" || specific === "mock") return specific;
  const global = envFlag("SOCIAL_MODE");
  if (global === "live") return "live";
  return "mock";
}

export function credentialsPresent(platform: PlatformId): boolean {
  switch (platform) {
    case "instagram":
    case "facebook":
      return Boolean(process.env.META_APP_ID?.trim() && process.env.META_APP_SECRET?.trim());
    case "tiktok":
      return Boolean(process.env.TIKTOK_CLIENT_KEY?.trim() && process.env.TIKTOK_CLIENT_SECRET?.trim());
    case "google":
      return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
    case "linkedin":
      return Boolean(process.env.LINKEDIN_CLIENT_ID?.trim() && process.env.LINKEDIN_CLIENT_SECRET?.trim());
    case "x":
      return Boolean(process.env.X_CLIENT_ID?.trim() && process.env.X_CLIENT_SECRET?.trim());
  }
}

export function effectiveMode(platform: PlatformId): "mock" | "live" {
  if (requestedMode(platform) === "live" && credentialsPresent(platform)) return "live";
  return "mock";
}

export const PLAN_LIMITS: Record<
  string,
  { accounts: number; emails: number; label: string; price: number; blurb: string }
> = {
  starter: {
    accounts: 3,
    emails: 2000,
    label: "Starter",
    price: 29,
    blurb: "Three connected accounts, scheduling, weekly reports, and 2,000 campaign emails a month.",
  },
  growth: {
    accounts: 6,
    emails: 15000,
    label: "Growth",
    price: 79,
    blurb: "All six platforms, link tracking, bio page, conversion funnel, and 15,000 campaign emails a month.",
  },
  pro: {
    accounts: 6,
    emails: 50000,
    label: "Pro",
    price: 149,
    blurb: "Everything in Growth, plus extra team seats, shareable client reports, and 50,000 campaign emails a month.",
  },
};
