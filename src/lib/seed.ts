import { hashPassword } from "./auth";
import { sql, sqlOne } from "./db";
import { mockMetrics } from "./adapters/mock";
import { token } from "./ids";
import type { PlatformId } from "./platforms";

export const DEMO_BUSINESS_ID = "biz_harbor";
const DEMO_AUTHOR_ID = "usr_demo_author";

function svgCard(title: string, subtitle: string, from: string, to: string): Buffer {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1080" fill="url(#g)"/>
  <circle cx="860" cy="180" r="160" fill="rgba(255,255,255,0.12)"/>
  <circle cx="180" cy="900" r="220" fill="rgba(255,255,255,0.08)"/>
  <text x="80" y="500" fill="#fffaf4" font-family="Georgia, serif" font-size="72">${escapeXml(title)}</text>
  <text x="80" y="580" fill="#f3e6d4" font-family="Georgia, serif" font-size="36">${escapeXml(subtitle)}</text>
</svg>`;
  return Buffer.from(svg);
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function daysAgo(days: number, hour = 10): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 36e5);
}

async function retireLegacySeedAccounts(): Promise<void> {
  await sql(
    `insert into users (id, email, name, password_hash, is_demo, credentials_rotated_at)
     values ($1, $2, $3, $4, true, now())
     on conflict (id) do nothing`,
    [DEMO_AUTHOR_ID, "demo-author@demo.invalid", "Sample author", hashPassword(token(24))],
  );
  await sql("update posts set author_id = $1 where author_id in ('usr_maya', 'usr_luis')", [DEMO_AUTHOR_ID]);
  await sql("update invites set invited_by = null where invited_by in ('usr_maya', 'usr_luis')");
  await sql("delete from sessions where user_id in ('usr_maya', 'usr_luis')");
  await sql("delete from memberships where user_id in ('usr_maya', 'usr_luis')");
  await sql("delete from users where id in ('usr_maya', 'usr_luis') or email in ('maya@harborandpine.example', 'luis@harborandpine.example')");
}

async function rotateLegacyDemoSecrets(): Promise<void> {
  const business = await sqlOne<{ id: string }>(
    "select id from businesses where id = $1 and secrets_rotated_at is null",
    [DEMO_BUSINESS_ID],
  );
  if (!business) return;
  await sql(
    "update businesses set conversion_key = $2, report_token = $3, secrets_rotated_at = now() where id = $1",
    [DEMO_BUSINESS_ID, token(18), token(18)],
  );
}

async function pruneDemoVisitors(): Promise<void> {
  await sql(
    `delete from sessions
     where user_id in (
       select id from users
       where is_demo = true and id <> $1
         and id in (select user_id from memberships where business_id = $2 and role = 'demo')
     )`,
    [DEMO_AUTHOR_ID, DEMO_BUSINESS_ID],
  );
  await sql(
    `delete from memberships
     where business_id = $1 and role = 'demo'
       and user_id not in (select user_id from sessions)`,
    [DEMO_BUSINESS_ID],
  );
  await sql(
    `delete from users
     where is_demo = true and id <> $1
       and id not in (select user_id from memberships)`,
    [DEMO_AUTHOR_ID],
  );
}

export async function ensureDemoWorkspace(): Promise<void> {
  await ensureSeed();
  const business = await sqlOne<{ demo_reset_at: string | null }>(
    "select demo_reset_at from businesses where id = $1",
    [DEMO_BUSINESS_ID],
  );
  const stale =
    !business?.demo_reset_at || Date.now() - new Date(business.demo_reset_at).getTime() > 6 * 60 * 60 * 1000;
  if (stale) {
    await sql(
      `delete from post_metrics where post_target_id in (
         select t.id from post_targets t
         join posts p on p.id = t.post_id
         where p.business_id = $1 and p.author_id <> $2 and p.author_id in (select id from users where is_demo = true)
       )`,
      [DEMO_BUSINESS_ID, DEMO_AUTHOR_ID],
    );
    await sql(
      `delete from post_targets where post_id in (
         select id from posts where business_id = $1 and author_id <> $2 and author_id in (select id from users where is_demo = true)
       )`,
      [DEMO_BUSINESS_ID, DEMO_AUTHOR_ID],
    );
    await sql(
      `delete from posts where business_id = $1 and author_id <> $2 and author_id in (select id from users where is_demo = true)`,
      [DEMO_BUSINESS_ID, DEMO_AUTHOR_ID],
    );
    await sql("delete from media_upload_chunks where upload_id in (select id from media_uploads where business_id = $1)", [DEMO_BUSINESS_ID]);
    await sql("delete from media_uploads where business_id = $1", [DEMO_BUSINESS_ID]);
    await sql("delete from cloud_import_jobs where business_id = $1", [DEMO_BUSINESS_ID]);
    await sql(
      `delete from media_assets
       where business_id = $1
         and id not in ('med_latte', 'med_beans', 'med_hours', 'med_pastry')
         and id not in (select media_id from posts where business_id = $1 and media_id is not null)`,
      [DEMO_BUSINESS_ID],
    );
    await pruneDemoVisitors();
    await sql("update businesses set demo_reset_at = now(), is_demo = true where id = $1", [DEMO_BUSINESS_ID]);
  }
}

/** Every sample post gets its own picture, so the calendar never shows the same one twice. */
const POST_PICTURES = [
  { post: "pst_wholesale", id: "med_wholesale", title: "Wholesale list", subtitle: "Open for January", from: "#3b3a2a", to: "#8a8650" },
  { post: "pst_review", id: "med_review", title: "Thank you", subtitle: "We saved you a seat", from: "#4a2c45", to: "#96638d" },
  { post: "pst_soon", id: "med_soon", title: "New year blend", subtitle: "Ready to preorder", from: "#1d4650", to: "#4d929c" },
  { post: "pst_nye", id: "med_nye", title: "New Year's Eve", subtitle: "We close at 2pm", from: "#27264a", to: "#6462a3" },
  { post: "pst_class", id: "med_class", title: "Cupping class", subtitle: "Eight seats left", from: "#7a4a1c", to: "#d1a14e" },
];

async function ensurePostPictures(): Promise<void> {
  for (const item of POST_PICTURES) {
    await sql(
      `insert into media_assets (id, business_id, filename, mime, bytes)
       values ($1, $2, $3, 'image/svg+xml', $4)
       on conflict (id) do nothing`,
      [item.id, DEMO_BUSINESS_ID, `${item.id}.svg`, svgCard(item.title, item.subtitle, item.from, item.to)],
    );
    await sql(
      `update posts set media_id = $1
       where id = $2 and business_id = $3 and media_id in ('med_latte', 'med_beans', 'med_hours', 'med_pastry')`,
      [item.id, item.post, DEMO_BUSINESS_ID],
    );
  }
}

async function refreshDemoPresentation(): Promise<void> {
  await ensurePostPictures();
  await retireLegacySeedAccounts();
  await rotateLegacyDemoSecrets();
  await sql("update businesses set is_demo = true, plan = 'pro', plan_status = 'active' where id = $1", [DEMO_BUSINESS_ID]);
  await sql(
    `update posts set caption = $1 where id = 'pst_soon' and caption like 'New year blend drops tomorrow%'`,
    ["The new year blend is ready. Tasting notes and the preorder link go out with this post."],
  );
  const accounts = await sql<{ id: string; followers: number }>(
    "select id, followers from social_accounts where business_id = 'biz_harbor'",
  );
  for (const account of accounts) {
    const daily = 3 + (account.followers % 11);
    for (let day = 28; day >= 0; day -= 1) {
      const followers = Math.max(100, Math.round(account.followers - day * daily - (day % 4)));
      await sql(
        `insert into follower_snapshots (id, social_account_id, business_id, captured_on, followers)
         values ($4, $1, 'biz_harbor', $2, $3)
         on conflict (social_account_id, captured_on) do update set followers = excluded.followers`,
        [account.id, daysAgo(day).toISOString().slice(0, 10), followers, `fol_${account.id}_${daysAgo(day).toISOString().slice(0, 10)}`],
      );
    }
  }
}

export async function ensureSeed(): Promise<void> {
  const existing = await sqlOne("select id from businesses where id = $1", [DEMO_BUSINESS_ID]);
  if (existing) {
    await refreshDemoPresentation();
    const { ensureEmailDemo } = await import("./email-seed");
    await ensureEmailDemo();
    const { ensureConversionDemo } = await import("./conversion-seed");
    await ensureConversionDemo();
    return;
  }

  await sql(
    `insert into users (id, email, name, password_hash, is_demo, credentials_rotated_at)
     values ($1, $2, $3, $4, true, now())`,
    [DEMO_AUTHOR_ID, "demo-author@demo.invalid", "Sample author", hashPassword(token(24))],
  );

  await sql(
    `insert into businesses
      (id, name, slug, website, timezone, plan, plan_status, conversion_key, report_token, secrets_rotated_at, is_demo, demo_reset_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now(), true, now())`,
    [
      "biz_harbor",
      "Sample Coffee Shop",
      "sample-coffee-shop",
      "https://example.com",
      "America/New_York",
      "pro",
      "active",
      token(18),
      token(18),
    ],
  );

  const accounts: { id: string; platform: PlatformId; handle: string; name: string; followers: number }[] = [
    { id: "acc_ig", platform: "instagram", handle: "samplecoffeeshop", name: "Sample Coffee Shop", followers: 12840 },
    { id: "acc_fb", platform: "facebook", handle: "samplecoffeeshop", name: "Sample Coffee Shop", followers: 9620 },
    { id: "acc_tt", platform: "tiktok", handle: "samplecoffeeshop", name: "Sample Coffee Shop", followers: 22110 },
    { id: "acc_gb", platform: "google", handle: "Sample Coffee Shop", name: "Sample Coffee Shop", followers: 1840 },
    { id: "acc_li", platform: "linkedin", handle: "samplecoffeeshop", name: "Sample Coffee Shop", followers: 2160 },
    { id: "acc_x", platform: "x", handle: "samplecoffeeshop", name: "Sample Coffee Shop", followers: 5430 },
  ];

  for (const account of accounts) {
    await sql(
      `insert into social_accounts
        (id, business_id, platform, handle, display_name, mode, status, external_id, followers)
       values ($1,'biz_harbor',$2,$3,$4,'mock','connected',$5,$6)`,
      [account.id, account.platform, account.handle, account.name, `mock_${account.platform}`, account.followers],
    );
    for (let day = 28; day >= 0; day -= 1) {
      const daily = 3 + (account.followers % 11);
      const growth = Math.round(account.followers - day * daily - (day % 4));
      const captured = daysAgo(day).toISOString().slice(0, 10);
      await sql(
        `insert into follower_snapshots (id, social_account_id, business_id, captured_on, followers)
         values ($1,$2,'biz_harbor',$3,$4)`,
        [`fol_${account.id}_${day}`, account.id, captured, Math.max(100, growth)],
      );
    }
  }

  const media = [
    { id: "med_latte", title: "Maple latte", subtitle: "Back for the holidays", from: "#6b3a2a", to: "#c4784a" },
    { id: "med_beans", title: "Single origin", subtitle: "Ethiopia Guji, roasted Friday", from: "#1f3d32", to: "#3f7a5c" },
    { id: "med_hours", title: "Holiday hours", subtitle: "Open 7am – 4pm", from: "#243044", to: "#4d6d8c" },
    { id: "med_pastry", title: "Cardamom bun", subtitle: "Out of the oven at 8", from: "#7a3e2e", to: "#d08a4c" },
  ];
  for (const item of media) {
    await sql(
      `insert into media_assets (id, business_id, filename, mime, bytes)
       values ($1,'biz_harbor',$2,'image/svg+xml',$3)`,
      [item.id, `${item.id}.svg`, svgCard(item.title, item.subtitle, item.from, item.to)],
    );
  }

  const published: {
    id: string;
    caption: string;
    media: string;
    days: number;
    hour: number;
    platforms: PlatformId[];
  }[] = [
    {
      id: "pst_latte",
      caption: "Maple latte is back. Oat milk, a little sea salt, gone by noon if last year is any guide. Link in bio to order ahead.",
      media: "med_latte",
      days: 2,
      hour: 13,
      platforms: ["instagram", "facebook", "tiktok", "x"],
    },
    {
      id: "pst_beans",
      caption: "Friday roast: Ethiopia Guji. Blueberry, cocoa, and a clean finish. Bags are on the bar and online.",
      media: "med_beans",
      days: 5,
      hour: 17,
      platforms: ["instagram", "facebook", "linkedin"],
    },
    {
      id: "pst_hours",
      caption: "Holiday hours this week: 7am to 4pm. The pastry case is stocked, and the back room is open for laptop mornings.",
      media: "med_hours",
      days: 8,
      hour: 22,
      platforms: ["facebook", "google", "x"],
    },
    {
      id: "pst_pastry",
      caption: "Cardamom buns at 8. We made an extra tray because yesterday sold out before the school run.",
      media: "med_pastry",
      days: 11,
      hour: 13,
      platforms: ["instagram", "tiktok", "facebook"],
    },
    {
      id: "pst_wholesale",
      caption: "Cafes and offices: our wholesale list for January is open. Tell us your volume and we will send the roast schedule.",
      media: "med_beans",
      days: 16,
      hour: 22,
      platforms: ["linkedin", "x", "facebook"],
    },
    {
      id: "pst_review",
      caption: "Thank you for the notes on Google this month. If the corner table was yours, we saved you a seat.",
      media: "med_latte",
      days: 21,
      hour: 17,
      platforms: ["google", "instagram", "facebook"],
    },
  ];

  for (const post of published) {
    const publishedAt = daysAgo(post.days, post.hour);
    await sql(
      `insert into posts (id, business_id, author_id, caption, brief, media_id, media_kind, scheduled_at, status, published_at)
       values ($1,'biz_harbor',$6,$2,$3,$4,'image',$5,'published',$5)`,
      [post.id, post.caption, "Seeded demo post", post.media, publishedAt.toISOString(), DEMO_AUTHOR_ID],
    );
    for (const platform of post.platforms) {
      const account = accounts.find((item) => item.platform === platform)!;
      const targetId = `tgt_${post.id}_${platform}`;
      const remoteId = `mock_${platform}_${post.id}`;
      await sql(
        `insert into post_targets
          (id, post_id, business_id, platform, social_account_id, status, remote_id, remote_url, published_at)
         values ($1,$2,'biz_harbor',$3,$4,'published',$5,$6,$7)`,
        [
          targetId,
          post.id,
          platform,
          account.id,
          remoteId,
          `https://example.com/${platform}/${account.handle}/${post.id}`,
          publishedAt.toISOString(),
        ],
      );
      const metrics = mockMetrics(remoteId, platform, post.days * 24);
      await sql(
        `insert into post_metrics
          (id, post_target_id, business_id, likes, comments, shares, saves, reach, impressions, views, interactions)
         values ($1,$2,'biz_harbor',$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          `met_${targetId}`,
          targetId,
          metrics.likes,
          metrics.comments,
          metrics.shares,
          metrics.saves,
          metrics.reach,
          metrics.impressions,
          metrics.views,
          metrics.interactions,
        ],
      );
    }
  }

  const scheduled = [
    {
      id: "pst_soon",
      caption: "The new year blend is ready. Tasting notes and the preorder link go out with this post.",
      hours: 0.03,
      platforms: ["instagram", "facebook", "x"] as PlatformId[],
      media: "med_beans",
    },
    {
      id: "pst_nye",
      caption: "We close at 2pm on New Year's Eve. Last call for holiday tins is noon.",
      hours: 26,
      platforms: ["instagram", "facebook", "google", "x"] as PlatformId[],
      media: "med_hours",
    },
    {
      id: "pst_class",
      caption: "Saturday cupping class: six coffees, no jargon required. Eight seats left.",
      hours: 74,
      platforms: ["instagram", "linkedin", "facebook"] as PlatformId[],
      media: "med_latte",
    },
  ];

  for (const post of scheduled) {
    const when = hoursFromNow(post.hours);
    await sql(
      `insert into posts (id, business_id, author_id, caption, brief, media_id, media_kind, scheduled_at, status)
       values ($1,'biz_harbor',$6,$2,$3,$4,'image',$5,'scheduled')`,
      [post.id, post.caption, "Queued for the demo calendar", post.media, when.toISOString(), DEMO_AUTHOR_ID],
    );
    for (const platform of post.platforms) {
      const account = accounts.find((item) => item.platform === platform)!;
      await sql(
        `insert into post_targets (id, post_id, business_id, platform, social_account_id, status)
         values ($1,$2,'biz_harbor',$3,$4,'scheduled')`,
        [`tgt_${post.id}_${platform}`, post.id, platform, account.id],
      );
    }
  }

  await sql(
    `insert into posts (id, business_id, author_id, caption, brief, media_id, media_kind, status)
     values ('pst_draft','biz_harbor',$3,$1,$2,'med_pastry','image','draft')`,
    ["Draft: staff pick for January, waiting on the photo from Luis.", "Hold until the bag design is final", DEMO_AUTHOR_ID],
  );
  await sql(
    `insert into post_targets (id, post_id, business_id, platform, social_account_id, status)
     values ('tgt_draft_ig','pst_draft','biz_harbor','instagram','acc_ig','draft')`,
  );

  await ensurePostPictures();

  await sql(
    `insert into short_links (id, business_id, code, destination_url, label, post_id, source) values
     ('lnk_order','biz_harbor','hporder','/demo/shop','Order ahead','pst_latte','post'),
     ('lnk_beans','biz_harbor','hpbeans','/demo/shop','Shop beans','pst_beans','post'),
     ('lnk_menu','biz_harbor','hpmenu','/demo/shop','Holiday menu',null,'bio'),
     ('lnk_class','biz_harbor','hpclass','/demo/shop','Cupping class',null,'bio'),
     ('lnk_jobs','biz_harbor','hpjobs','/demo/shop','Now hiring',null,'bio')`,
  );

  await sql(
    `insert into bio_pages (business_id, headline, bio, accent)
     values ('biz_harbor','Sample Coffee Shop','Neighborhood coffee, holiday tins, and a quiet table by the window.','#1f6b4a')`,
  );
  await sql(
    `insert into bio_links (id, business_id, link_id, label, sort_order) values
     ('bio_1','biz_harbor','lnk_order','Order ahead',1),
     ('bio_2','biz_harbor','lnk_menu','Holiday menu',2),
     ('bio_3','biz_harbor','lnk_class','Book a cupping',3),
     ('bio_4','biz_harbor','lnk_jobs','Work with us',4)`,
  );

  const clickPlan: { link: string; source: string; post: string | null; count: number }[] = [
    { link: "lnk_order", source: "post", post: "pst_latte", count: 86 },
    { link: "lnk_beans", source: "post", post: "pst_beans", count: 54 },
    { link: "lnk_menu", source: "bio", post: null, count: 41 },
    { link: "lnk_class", source: "bio", post: null, count: 27 },
    { link: "lnk_order", source: "bio", post: null, count: 33 },
    { link: "lnk_jobs", source: "bio", post: null, count: 12 },
  ];
  let clickN = 0;
  for (const plan of clickPlan) {
    for (let i = 0; i < plan.count; i += 1) {
      clickN += 1;
      const when = daysAgo(i % 12, 9 + (i % 8));
      await sql(
        `insert into link_clicks (id, link_id, business_id, source, post_id, clicked_at, user_agent, referrer)
         values ($1,$2,'biz_harbor',$3,$4,$5,$6,$7)`,
        [
          `clk_${clickN}`,
          plan.link,
          plan.source,
          plan.post,
          when.toISOString(),
          "Mozilla/5.0 demo",
          plan.source === "bio" ? "https://postrooted.local/b/sample-coffee-shop" : "https://instagram.com",
        ],
      );
    }
  }

  const goals = [
    { goal: "order", link: "lnk_order", count: 19, value: 1450 },
    { goal: "order", link: "lnk_beans", count: 11, value: 2200 },
    { goal: "class_signup", link: "lnk_class", count: 7, value: 4500 },
    { goal: "menu_view", link: "lnk_menu", count: 14, value: 0 },
  ];
  let convN = 0;
  for (const goal of goals) {
    for (let i = 0; i < goal.count; i += 1) {
      convN += 1;
      await sql(
        `insert into conversions (id, business_id, link_id, goal, value_cents, source, created_at)
         values ($1,'biz_harbor',$2,$3,$4,'pixel',$5)`,
        [`cnv_${convN}`, goal.link, goal.goal, goal.value, daysAgo(i % 10, 16).toISOString()],
      );
    }
  }

  const { ensureEmailDemo } = await import("./email-seed");
  await ensureEmailDemo();
  const { ensureConversionDemo } = await import("./conversion-seed");
  await ensureConversionDemo();
}
