import { INTEGRATIONS } from "@/lib/integrations";
import { PLAN_LIMITS } from "@/lib/platforms";
import { signupsOpen } from "@/lib/signups";

export const HELP_FALLBACK =
  "I'm Ashlyn, PostRooted's assistant. I can help with plans, publishing, analytics, links, email campaigns, and how a shop or studio would use them. Try asking about a bakery, restaurant, or salon, or open the read-only demo. You can also get started on the sign-up page or read the Privacy Policy.";

export function helpKnowledge(): string {
  const plans = Object.values(PLAN_LIMITS)
    .map((plan) => `${plan.label}: $${plan.price} a month, ${plan.accounts} accounts, ${plan.seats} seats, ${plan.postsPerMonth ?? "unlimited"} posts a month, ${plan.emails} campaign emails, ${plan.contacts} contacts, analytics ${plan.analyticsDays == null ? "unlimited" : `${plan.analyticsDays} days`}, cloud imports ${plan.cloudImports ? "yes" : "device upload only"}, bio ${plan.bio ? "yes" : "no"}, approvals ${plan.approvals ? "yes" : "no"}. ${plan.blurb}`)
    .join(" ");
  const platforms = INTEGRATIONS.filter((item) => item.status === "available")
    .map((item) => `${item.name} (${item.description})`)
    .join(" ");
  return [
    "PostRooted is a social scheduling, analytics, and email campaign app for shops, studios, restaurants, salons, bakeries, and local teams.",
    `Integrations: ${platforms} The full list is on the Integrations page.`,
    "Publishing: one calendar and queue can schedule a post to connected accounts.",
    "Best times to post: once a business has at least 6 posts with results, the calendar and compose page show the hours when its own posts did best. Results come from Instagram, Facebook, and X.",
    "Caption help: on the compose page, Ashlyn can write 3 caption ideas, change a caption's tone, or add hashtags. People choose what to use and check it before posting.",
    "Analytics: engagement, followers, and click-to-conversion figures.",
    "Links: a bio page, tracked links, and conversion tracking. A shop adds PostRooted's script to its own website, and it only tracks visitors who accept tracking. A server can also send sales. Setup steps are on the Conversions page. Older tracking links still work.",
    "Reports: weekly report with CSV and PDF export.",
    "Email campaigns: contacts, lists, tags, consent, unsubscribe links, and monthly send caps. See the Email page.",
    "Team: owners and admins invite teammates. Members see only their business.",
    `Plans: ${plans} Plans are paid monthly, and there is no annual price.`,
    "A plan starts once Stripe confirms the payment. People who cancel keep their plan until the end of the month they paid for.",
    "Open Demo shows a sample coffee shop on the Pro plan, so every feature is visible. It cannot change plans, teammates, or real platform accounts.",
    signupsOpen()
      ? "Getting started: create a business on the sign-up page, choose a plan, then connect accounts."
      : "Getting started: PostRooted is not open to new businesses yet. Nobody can create an account or buy a plan today. They can join the waitlist on the sign-up page and will be emailed when sign-ups open. There is no opening date to share. The demo is open now.",
    "PostRooted cannot post to real social accounts yet. It uses sample data until each social network approves it.",
    "Privacy: PostRooted stores account details, business profile, scheduled posts, encrypted connected-account tokens, email contacts a business imports, and analytics needed to run the service. It does not sell personal data. Details are on the Privacy Policy, Terms of Service, and Data deletion pages.",
    "Ashlyn gives AI answers to signed-out visitors and on every plan, including Starter. Anonymous visitors can ask about 20 questions an hour. If a limit is hit or the AI key is unavailable, Ashlyn falls back to short FAQ answers.",
    "The assistant cannot see customer workspaces, posts, account data, or payments. The owner personally answers questions about refunds, billing, and private information.",
    "Use-case guidance: apply only the features above. A bakery can schedule the morning pastry post, put the order link in the bio page, and email opted-in regulars about a weekend special. A restaurant can queue the week's specials, track which post drove a reservation or order click, and send a campaign to a consented guest list. A salon can schedule appointment openings, share a booking link, and email clients who opted in. Do not invent integrations, results, prices, or policies.",
  ].join(" ");
}

const CANNED: { keys: string[]; answer: string }[] = [
  {
    keys: ["bakery", "baker", "pastry", "cake"],
    answer:
      "A bakery can queue the morning pastry post to Instagram, Facebook, and the other connected accounts, put the order-ahead link on the bio page, and see which post led to a click. It can also email regulars who opted in about a weekend special, with an unsubscribe link on every campaign. Open the demo to see the same flow on sample data, or start on the sign-up page.",
  },
  {
    keys: ["restaurant", "cafe", "coffee", "menu", "diner"],
    answer:
      "A restaurant can schedule the week's specials once, track which post or bio link led to an order or reservation click, and send a campaign to guests who opted in. The weekly report pulls those results together. The read-only demo is a coffee shop sample if you want to look around first.",
  },
  {
    keys: ["salon", "spa", "barber", "stylist", "appointment"],
    answer:
      "A salon can schedule open-appointment posts, share a booking link from the bio page, and email clients who opted in when a chair opens up. Analytics show which posts drew engagement, and the weekly report can be exported as CSV or PDF.",
  },
  {
    keys: ["price", "pricing", "plan", "starter", "growth", "pro", "cost"],
    answer: `Starter is $${PLAN_LIMITS.starter.price} a month: 3 accounts, 1 seat, 30 posts, 30-day analytics, device uploads, 10 links, 1 conversion goal, and ${PLAN_LIMITS.starter.emails.toLocaleString()} emails. Growth is $${PLAN_LIMITS.growth.price} a month and is the most popular plan: 6 accounts, 3 seats, 150 posts, 1 year of analytics, cloud imports, bio page, conversions, and ${PLAN_LIMITS.growth.emails.toLocaleString()} emails. Pro is $${PLAN_LIMITS.pro.price} a month: 12 accounts with more than one per platform, 10 seats, unlimited posts and history, approvals, white-label reports, and ${PLAN_LIMITS.pro.emails.toLocaleString()} emails. Ashlyn gives AI answers on every plan and to signed-out visitors. Compare them on the Pricing page.`,
  },
  {
    keys: ["platform", "integration", "integrations", "instagram", "facebook", "tiktok", "linkedin", "google", "dropbox", "stripe", "resend"],
    answer: `PostRooted connects ${INTEGRATIONS.filter((item) => item.category === "social").map((item) => item.name).join(", ")}. Media, email, conversion, and billing connections are listed on the Integrations page.`,
  },
  {
    keys: ["demo", "sample"],
    answer: "Open Demo starts a read-only sample coffee shop. It cannot change a real business.",
  },
  {
    keys: ["start", "signup", "sign up", "waitlist", "wait list", "getting started", "account"],
    answer: "Go to the sign-up page to get started. If sign-ups are not open yet, you can join the waitlist there and get an email when they are. You can open the read-only demo any time.",
  },
  {
    keys: ["privacy", "data", "delete", "terms"],
    answer: "Privacy, terms, and data deletion are covered on the Privacy Policy, Terms of Service, and Data deletion pages. PostRooted does not sell personal data.",
  },
  {
    keys: ["calendar", "schedule", "publish", "queue"],
    answer: "Publishing uses one calendar and queue across the connected platforms. See the Publishing page.",
  },
  {
    keys: ["analytic", "follower", "engagement"],
    answer: "Analytics cover engagement, followers, and click-to-conversion results. See the Analytics page.",
  },
  {
    keys: ["link", "bio", "conversion", "click"],
    answer: "Tracked links and the bio page record clicks and conversions. See the Links page.",
  },
  {
    keys: ["email", "campaign", "contact", "unsubscribe"],
    answer: "Email campaigns use opted-in contacts, an unsubscribe link, and a monthly send cap. See the Email page.",
  },
  {
    keys: ["report", "csv", "pdf"],
    answer: "Weekly reports can be exported as CSV or PDF. See the Reports page.",
  },
  {
    keys: ["team", "invite", "member"],
    answer: "Owners and admins invite teammates. Members see only their own business. See the Team page.",
  },
  {
    keys: ["help", "how would", "use case", "shop", "studio", "business"],
    answer:
      "PostRooted helps a local business schedule posts, follow link clicks through to a conversion, and email people who opted in. Ask about a bakery, restaurant, or salon for a concrete example, or open the read-only demo.",
  },
];

export function cannedAnswer(question: string): string {
  const text = question.toLowerCase();
  const match = CANNED.find((item) => item.keys.some((key) => text.includes(key)));
  return match?.answer ?? HELP_FALLBACK;
}
