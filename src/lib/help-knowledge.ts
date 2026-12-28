import { PLAN_LIMITS, PLATFORM_META, PLATFORMS } from "@/lib/platforms";

export const HELP_FALLBACK =
  "I don't know that from PostRooted's public pages. You can start at /signup, open the read-only demo, or read /privacy. A contact email is not published yet.";

export function helpKnowledge(): string {
  const plans = Object.values(PLAN_LIMITS)
    .map((plan) => `${plan.label}: $${plan.price}/month placeholder, ${plan.accounts} accounts, ${plan.emails} campaign emails a month. ${plan.blurb}`)
    .join(" ");
  const platforms = PLATFORMS.map((platform) => PLATFORM_META[platform].name).join(", ");
  return [
    "PostRooted is a social scheduling and analytics app for shops, studios, and local teams.",
    `Supported platforms: ${platforms}.`,
    "Publishing: one calendar and queue can schedule a post to connected accounts.",
    "Analytics: engagement, followers, and click-to-conversion figures.",
    "Links: a bio page, tracked links, and conversion tracking. New links add pr_click; older sprout_click links still track.",
    "Reports: weekly report with CSV and PDF export.",
    "Email campaigns: contacts, lists, tags, consent, unsubscribe links, and monthly send caps. See /features/email.",
    "Team: owners and admins invite teammates. Members see only their business.",
    `Plans: ${plans} There is no annual price in the current config. Prices are placeholders until billing is configured.`,
    "Without Stripe keys, choosing a plan activates it immediately.",
    "Open Demo starts a read-only Harbor & Pine sample workspace. It cannot change plans, teammates, accounts, or real businesses.",
    "Getting started: create a business at /signup, choose a plan, then connect accounts.",
    "Live social publishing stays in sample-data mode until each platform's developer app is approved and its keys are added.",
    "Privacy: PostRooted stores account details, business profile, scheduled posts, encrypted connected-account tokens, and analytics needed to run the service. It does not sell personal data. Details are on /privacy, /terms, and /data-deletion.",
    "The assistant cannot see customer workspaces, posts, or account data.",
  ].join(" ");
}

const CANNED: { keys: string[]; answer: string }[] = [
  {
    keys: ["price", "pricing", "plan", "starter", "growth", "pro", "cost"],
    answer: `Starter is $${PLAN_LIMITS.starter.price}/month, Growth is $${PLAN_LIMITS.growth.price}/month, and Pro is $${PLAN_LIMITS.pro.price}/month. These are placeholder monthly prices. Compare them at /pricing.`,
  },
  {
    keys: ["platform", "instagram", "facebook", "tiktok", "linkedin", "google"],
    answer: "PostRooted supports Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X.",
  },
  {
    keys: ["demo", "sample", "harbor"],
    answer: "Open Demo starts a read-only Harbor & Pine sample workspace. It cannot change a real business.",
  },
  {
    keys: ["start", "signup", "sign up", "getting started", "account"],
    answer: "Create a business at /signup, choose a plan, then connect accounts. You can also open the read-only demo first.",
  },
  {
    keys: ["privacy", "data", "delete", "terms"],
    answer: "Privacy, terms, and data deletion are on /privacy, /terms, and /data-deletion. PostRooted does not sell personal data.",
  },
  {
    keys: ["calendar", "schedule", "publish", "queue"],
    answer: "Publishing uses one calendar and queue across the connected platforms. See /features/publishing.",
  },
  {
    keys: ["analytic", "follower", "engagement"],
    answer: "Analytics cover engagement, followers, and click-to-conversion results. See /features/analytics.",
  },
  {
    keys: ["link", "bio", "conversion", "click"],
    answer: "Tracked links and the bio page record clicks and conversions. See /features/links.",
  },
  {
    keys: ["email", "campaign", "contact", "unsubscribe"],
    answer: "Email campaigns use opted-in contacts, an unsubscribe link, and a monthly send cap. See /features/email.",
  },
  {
    keys: ["report", "csv", "pdf"],
    answer: "Weekly reports can be exported as CSV or PDF. See /features/reports.",
  },
  {
    keys: ["team", "invite", "member"],
    answer: "Owners and admins invite teammates. Members see only their own business. See /features/team.",
  },
];

export function cannedAnswer(question: string): string {
  const text = question.toLowerCase();
  const match = CANNED.find((item) => item.keys.some((key) => text.includes(key)));
  return match?.answer ?? HELP_FALLBACK;
}
