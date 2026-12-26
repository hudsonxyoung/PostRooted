# Sprout

Sprout is a multi-tenant social scheduling and analytics app for small businesses. A business can subscribe, connect Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X, schedule posts, and review engagement plus click-to-conversion results.

Platform APIs stay in sample-data mode until each network's developer app is approved. The adapters already contain the live request shapes, and each platform can be flipped independently.

## Try the demo

```bash
npm install
npm run dev
```

Open the local URL, then use **Open the Harbor & Pine demo** for a read-only sample workspace, or create a business and sign in with that account.

The demo workspace is separate from real businesses. It includes sample accounts, past posts, a queue, tracked links, a bio page at `/b/harbor-pine`, and seeded clicks and conversions. It resets periodically and cannot change plans, teammates, or connected accounts.

A newly composed post defaults to about two minutes from now so you can watch the publisher send it. The scheduler also checks for due posts every 15 seconds.

## Plans and Stripe

Starter, Growth, and Pro are placeholder tiers. If `STRIPE_SECRET_KEY` and the matching `STRIPE_PRICE_*` values are set, checkout creates a Stripe subscription session. Without those keys, choosing a plan activates it immediately so the rest of the product can be tried.

Webhook endpoint: `/api/billing/webhook`.

## Going live on a platform

Leave `SOCIAL_MODE` unset or set it to `mock` for the demo. To use a real network, finish that platform's app review, store the credentials as environment secrets, connect the account with a real access token, and set the platform mode to `live`.

| Platform | Mode flag | Credentials | Review needed |
| --- | --- | --- | --- |
| Instagram | `INSTAGRAM_MODE=live` | `META_APP_ID`, `META_APP_SECRET` | Meta App Review for content publishing and insights |
| Facebook | `FACEBOOK_MODE=live` | `META_APP_ID`, `META_APP_SECRET` | Meta App Review for Page posting and engagement |
| TikTok | `TIKTOK_MODE=live` | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` | Content Posting API audit and `video.publish` |
| Google Business Profile | `GOOGLE_MODE=live` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Business Profile API access and `business.manage` |
| LinkedIn | `LINKEDIN_MODE=live` | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | Community Management API approval |
| X | `X_MODE=live` | `X_CLIENT_ID`, `X_CLIENT_SECRET` | X developer access for posting and metrics |

Live publishing also needs a public media URL. Set `APP_PUBLIC_URL` to the deployed origin once media can be fetched by the networks.

## Data

Each business only sees its own posts, accounts, links, and reports. Team members join through an invite link. Local development stores data in `.pglite/`. A published deployment uses Postgres when `DATABASE_URL` is set.
