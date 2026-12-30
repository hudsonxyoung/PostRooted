# PostRooted

PostRooted is a multi-tenant social scheduling and analytics app for small businesses. A business can subscribe, connect Instagram, Facebook, TikTok, Google Business Profile, LinkedIn, and X, schedule posts, and review engagement plus click-to-conversion results.

Platform APIs stay in sample-data mode until each network's developer app is approved. The adapters already contain the live request shapes, and each platform can be flipped independently.

## Try the demo

```bash
npm install
npm run dev
```

Open the local URL, then use **Open Demo** for a read-only sample workspace, or create a business and sign in with that account.

The demo workspace is separate from real businesses. It includes sample accounts, past posts, a queue, tracked links, a bio page at `/b/sample-coffee-shop`, and seeded clicks and conversions. It resets periodically and cannot change plans, teammates, or connected accounts.

A newly composed post defaults to about two minutes from now so you can watch the publisher send it. The scheduler also checks for due posts every 15 seconds.

## Email campaigns

Contacts, lists, and campaigns live inside each workspace. Without `RESEND_API_KEY`, sends are logged in mock mode. With the key, PostRooted sends through Resend. Point the Resend webhook at `/api/email/webhook` and store the signing secret as `RESEND_WEBHOOK_SECRET`. Until a workspace verifies its own domain, campaigns use `EMAIL_SHARED_FROM`, which defaults to the shared PostRooted sender.

Unsubscribe links, open and click tracking, and the provider webhook must be reachable by people and services that are not signed in to the app.

## Plans and Stripe

Starter is $50, Growth is $150, and Pro is $250 a month. Growth is marked most popular. Limits for accounts, seats, posts, storage, cloud imports, analytics history, conversions, links, email, reports, and approvals are enforced in the app. The sample demo stays on Pro. If `STRIPE_SECRET_KEY` and the matching `STRIPE_PRICE_*` values are set, checkout creates a Stripe subscription session. Without those keys, choosing a plan activates it immediately so the rest of the product can be tried.

Webhook endpoint: `/api/billing/webhook`.

## Ashlyn and the owner

Ashlyn only has public facts and the visitor's question. She has no tools and no database access. `src/lib/ashlyn-guard.ts` sends questions about money or private information to the owner before any AI sees them. Every AI draft then passes fixed rules and a second, hidden Claude check in `src/lib/ashlyn-ai.ts`. If that check does not finish, the visitor gets a prewritten answer instead of the draft.

Requests wait in `owner_requests`. Set `OWNER_EMAIL` and `RESEND_API_KEY` to have them emailed to the owner. Keep the owner address in the host's settings, not in this public repository.

## Putting the site online

`render.yaml` describes the hosted setup: one always-on web service and one Postgres database on Render. Every merge to `main` updates the hosted site.

The hosted site shows a password screen (`src/lib/site-lock.ts`) until launch. If `SITE_PASSWORD` is missing or shorter than 12 characters, nobody can get in. Changing it signs everyone out of the preview. Only the health check and the signed Stripe and Resend webhooks skip the lock, so social network reviews and live publishing need the site to be public.

1. In Render, create a Blueprint from this repository and enter `SITE_PASSWORD` when asked.
2. In the domain's DNS, remove any forwarding, old `A` records, and `AAAA` records. Add an `A` record for `@` with `216.24.57.1`, and a `CNAME` for `www` with the service's `onrender.com` address.
3. Add other keys, such as `RESEND_API_KEY` and `OWNER_EMAIL`, in Render's Environment page. Never put them in this repository.

To make the site public, the owner sets `SITE_PUBLIC=1` in Render.

## Waitlist and sign-ups

The hosted site takes waitlist entries instead of sign-ups until the owner sets `SIGNUPS_OPEN=1` in Render. Existing accounts, team invites, and the demo keep working. Elsewhere sign-ups are open unless `SIGNUPS_OPEN=0`.

New entries are emailed to `OWNER_EMAIL`, at most once an hour. The full list is at `/waitlist`, only for someone signed in with that address after verifying it.

## Owner dashboard

`/owner` shows customers, plans, monthly revenue, failed payments, cancellations, and the questions Ashlyn passed on. It uses the same check as `/waitlist`: signed in with `OWNER_EMAIL`, after verifying it. Everyone else gets a "not found" page. Revenue is the sum of plan prices for active Stripe subscriptions, before promo codes.

## Going live on a platform

Leave `SOCIAL_MODE` unset or set it to `mock` for the demo. To use a real network, finish that platform's app review, store the credentials as environment secrets, and set the platform mode to `live`. Connecting an account then starts OAuth. If the keys are missing, Accounts shows that the platform is not configured.

The published app defaults `APP_PUBLIC_URL` to `https://postrooted.apps.grok.bot`. Set `APP_PUBLIC_URL` only when the public origin is different. The callback URLs to paste into each developer console are:

| Platform | Redirect / callback URL |
| --- | --- |
| Facebook | `https://postrooted.apps.grok.bot/api/oauth/facebook/callback` |
| Instagram | `https://postrooted.apps.grok.bot/api/oauth/instagram/callback` |
| TikTok | `https://postrooted.apps.grok.bot/api/oauth/tiktok/callback` |
| Google Business Profile | `https://postrooted.apps.grok.bot/api/oauth/google/callback` |
| LinkedIn | `https://postrooted.apps.grok.bot/api/oauth/linkedin/callback` |
| X | `https://postrooted.apps.grok.bot/api/oauth/x/callback` |

Meta also needs:

- Privacy Policy: `https://postrooted.apps.grok.bot/privacy`
- Terms of Service: `https://postrooted.apps.grok.bot/terms`
- Data deletion instructions: `https://postrooted.apps.grok.bot/data-deletion`
- Data deletion callback: `https://postrooted.apps.grok.bot/api/meta/data-deletion`

Live publishing fetches media from a signed URL under `https://postrooted.apps.grok.bot/api/media/signed/`.

| Platform | Mode flag | Credentials | Review needed |
| --- | --- | --- | --- |
| Instagram | `INSTAGRAM_MODE=live` | `META_APP_ID`, `META_APP_SECRET` | Meta App Review for content publishing and insights |
| Facebook | `FACEBOOK_MODE=live` | `META_APP_ID`, `META_APP_SECRET` | Meta App Review for Page posting and engagement |
| TikTok | `TIKTOK_MODE=live` | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` | Content Posting API audit and `video.publish` |
| Google Business Profile | `GOOGLE_MODE=live` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Business Profile API access and `business.manage` |
| LinkedIn | `LINKEDIN_MODE=live` | `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` | Community Management API approval |
| X | `X_MODE=live` | `X_CLIENT_ID`, `X_CLIENT_SECRET` | X developer access for posting and metrics |

Live publishing also needs a public media URL. The published default origin is `https://postrooted.apps.grok.bot`.

## Cloud library import

Compose and Media can import photos and videos from Google Photos, Google Drive, Dropbox, or the device camera roll. Imported files are copied into the workspace library and served through the existing signed media URLs. iCloud has no public API, so Camera roll uses the device picker. On iPhone, iPad, and Mac that opens the Photos library. Shared-album sync is not supported.

| Library | Callback | Credentials | Review needed |
| --- | --- | --- | --- |
| Google Photos Picker | `https://postrooted.apps.grok.bot/api/cloud/google-photos/callback` | Reuse `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Enable the Google Photos Picker API. | Google OAuth verification for `photospicker.mediaitems.readonly`, plus Google Photos partner review before a public launch |
| Google Drive Picker | `https://postrooted.apps.grok.bot/api/cloud/google-drive/callback` | Same Google client, plus `GOOGLE_PICKER_API_KEY`. Enable Drive API and Picker API. Scope is `drive.readonly` so existing photos and videos can be picked. | Google restricted-scope verification, and a security assessment if files are stored on the server |
| Dropbox Chooser | `https://postrooted.apps.grok.bot/api/cloud/dropbox/callback` | `DROPBOX_APP_KEY` and `DROPBOX_APP_SECRET`. Register the published domain on the Dropbox app. | Chooser itself does not need production approval. Dropbox OAuth needs production status after the app links more than a development-user limit |

The published app is private today. Google and Dropbox OAuth redirects, and the Dropbox Chooser domain check, need the app to be Public so those providers can return to PostRooted without a Grok Bot sign-in wall.

## Data

Each business only sees its own posts, accounts, links, and reports. Team members join through an invite link. Local development stores data in `.pglite/`. A published deployment uses Postgres when `DATABASE_URL` is set.
