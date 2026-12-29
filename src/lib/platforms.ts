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
    color: "#0d5bd1",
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
    color: "#1a5fbf",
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

export type PlanId = "starter" | "growth" | "pro";

export type PlanLimits = {
  accounts: number;
  accountsPerPlatform: number;
  seats: number;
  postsPerMonth: number | null;
  storageBytes: number;
  cloudImports: boolean;
  analyticsDays: number | null;
  accountComparison: boolean;
  goals: number | null;
  attribution: "goal" | "post" | "full";
  conversionImport: boolean;
  links: number | null;
  bio: boolean;
  emails: number;
  contacts: number;
  senderDomain: boolean;
  shareReports: boolean;
  whiteLabel: boolean;
  scheduledReports: boolean;
  approvals: boolean;
  ashlynAi: boolean;
  support: string;
  label: string;
  price: number;
  blurb: string;
};

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  starter: {
    accounts: 3,
    accountsPerPlatform: 1,
    seats: 1,
    postsPerMonth: 30,
    storageBytes: 500 * 1024 * 1024,
    cloudImports: false,
    analyticsDays: 30,
    accountComparison: false,
    goals: 1,
    attribution: "goal",
    conversionImport: false,
    links: 10,
    bio: false,
    emails: 2000,
    contacts: 500,
    senderDomain: false,
    shareReports: false,
    whiteLabel: false,
    scheduledReports: false,
    approvals: false,
    ashlynAi: true,
    support: "Email",
    label: "Starter",
    price: 50,
    blurb: "Three accounts, 30 scheduled posts a month, 30-day analytics, and 2,000 campaign emails.",
  },
  growth: {
    accounts: 6,
    accountsPerPlatform: 1,
    seats: 3,
    postsPerMonth: 150,
    storageBytes: 5 * 1024 * 1024 * 1024,
    cloudImports: true,
    analyticsDays: 365,
    accountComparison: true,
    goals: 5,
    attribution: "post",
    conversionImport: true,
    links: 100,
    bio: true,
    emails: 15000,
    contacts: 5000,
    senderDomain: true,
    shareReports: true,
    whiteLabel: false,
    scheduledReports: false,
    approvals: false,
    ashlynAi: true,
    support: "Email",
    label: "Growth",
    price: 150,
    blurb: "All six platforms, cloud imports, a year of analytics, bio page, conversions, and 15,000 campaign emails.",
  },
  pro: {
    accounts: 12,
    accountsPerPlatform: 3,
    seats: 10,
    postsPerMonth: null,
    storageBytes: 25 * 1024 * 1024 * 1024,
    cloudImports: true,
    analyticsDays: null,
    accountComparison: true,
    goals: null,
    attribution: "full",
    conversionImport: true,
    links: 1000,
    bio: true,
    emails: 50000,
    contacts: 25000,
    senderDomain: true,
    shareReports: true,
    whiteLabel: true,
    scheduledReports: true,
    approvals: true,
    ashlynAi: true,
    support: "Priority email",
    label: "Pro",
    price: 250,
    blurb: "Multiple accounts per platform, 10 seats, approvals, white-label reports, and 50,000 campaign emails.",
  },
};

export function planLimits(plan: string | null | undefined, demo = false): PlanLimits {
  if (demo) return PLAN_LIMITS.pro;
  if (plan === "growth" || plan === "pro" || plan === "starter") return PLAN_LIMITS[plan];
  return PLAN_LIMITS.starter;
}

