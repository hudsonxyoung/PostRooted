import { getAdapter, type PostMetrics } from "./adapters";
import { mockMetrics } from "./adapters/mock";
import { signMedia } from "./crypto-store";
import { sql, sqlOne } from "./db";
import { id } from "./ids";
import { usableAccessToken } from "./oauth";
import { isPlatform, type PlatformId } from "./platforms";
import { appPublicUrl } from "./public-url";

type DuePost = {
  id: string;
  business_id: string;
  caption: string;
  media_id: string | null;
  media_kind: string;
};

type TargetRow = {
  id: string;
  platform: string;
  social_account_id: string | null;
  handle: string | null;
  external_id: string | null;
  followers: number | null;
};

async function publicMediaUrl(mediaId: string | null): Promise<string | null> {
  if (!mediaId) return null;
  const base = appPublicUrl();
  if (!base) return null;
  const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
  const signature = await signMedia(mediaId, expiresAt);
  return `${base}/api/media/signed/${mediaId}?exp=${expiresAt}&sig=${encodeURIComponent(signature)}`;
}

export async function publishDuePosts(limit = 10, businessId?: string): Promise<number> {
  const due = await sql<DuePost>(
    `update posts
     set status = 'publishing'
     where id in (
       select id from posts
       where status = 'scheduled' and scheduled_at <= now()
         and ($2::text is null or business_id = $2)
         and business_id in (
           select id from businesses
           where is_demo = true
              or plan_status in ('active', 'trialing')
              or (plan_status = 'past_due' and plan_past_due_at > now() - interval '3 days')
         )
       order by scheduled_at asc
       limit $1
     )
     returning id, business_id, caption, media_id, media_kind`,
    [limit, businessId ?? null],
  );

  for (const post of due) {
    await publishOne(post);
  }
  return due.length;
}

async function publishOne(post: DuePost): Promise<void> {
  const media = post.media_id
    ? await sqlOne<{ bytes: Buffer | Uint8Array; mime: string }>(
        "select bytes, mime from media_assets where id = $1 and business_id = $2",
        [post.media_id, post.business_id],
      )
    : null;
  const bytes = media ? Buffer.from(media.bytes) : null;
  const targets = await sql<TargetRow>(
    `select t.id, t.platform, t.social_account_id, a.handle, a.external_id, a.followers
     from post_targets t
     left join social_accounts a on a.id = t.social_account_id
     where t.post_id = $1 and t.business_id = $2`,
    [post.id, post.business_id],
  );

  let failed = 0;
  for (const target of targets) {
    if (!isPlatform(target.platform)) {
      failed += 1;
      await sql("update post_targets set status = 'failed', error = $2 where id = $1", [
        target.id,
        "Unknown platform",
      ]);
      continue;
    }
    const platform = target.platform as PlatformId;
    try {
      const adapter = getAdapter(platform);
      const accessToken = target.social_account_id ? await usableAccessToken(target.social_account_id) : null;
      const result = await adapter.publish({
        platform,
        caption: post.caption,
        mediaUrl: await publicMediaUrl(post.media_id),
        mediaKind: post.media_kind === "video" || post.media_kind === "image" ? post.media_kind : "none",
        mediaBytes: bytes,
        mediaMime: media?.mime ?? null,
        accessToken,
        externalId: target.external_id,
        handle: target.handle ?? platform,
      });
      await sql(
        `update post_targets
         set status = 'published', remote_id = $2, remote_url = $3, error = null, published_at = now()
         where id = $1`,
        [target.id, result.remoteId, result.remoteUrl],
      );
      const metrics =
        adapter.mode === "mock"
          ? mockMetrics(result.remoteId, platform, 1)
          : await adapter.fetchPostMetrics(result.remoteId, accessToken).catch(() => null);
      // A real post never gets made-up numbers. The next refresh tries again.
      if (metrics) await saveMetrics(target.id, post.business_id, metrics);
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : "Publish failed";
      await sql("update post_targets set status = 'failed', error = $2 where id = $1", [target.id, message.slice(0, 400)]);
    }
  }

  await sql(
    `update posts
     set status = $2, published_at = case when $2 = 'published' then now() else published_at end
     where id = $1`,
    [post.id, failed === targets.length && targets.length > 0 ? "failed" : "published"],
  );
}

export async function refreshMockMetrics(): Promise<void> {
  const rows = await sql<{
    target_id: string;
    business_id: string;
    platform: string;
    remote_id: string;
    published_at: string;
  }>(
    `select t.id as target_id, t.business_id, t.platform, t.remote_id, t.published_at
     from post_targets t
     where t.status = 'published' and t.remote_id like 'mock_%' and t.published_at is not null`,
  );
  for (const row of rows) {
    if (!isPlatform(row.platform) || !row.remote_id) continue;
    const ageHours = Math.max(1, (Date.now() - new Date(row.published_at).getTime()) / 36e5);
    const metrics = mockMetrics(row.remote_id, row.platform, ageHours);
    const latest = await sqlOne<{ id: string }>(
      "select id from post_metrics where post_target_id = $1 order by captured_at desc limit 1",
      [row.target_id],
    );
    if (latest) {
      await sql(
        `update post_metrics
         set likes = $2, comments = $3, shares = $4, saves = $5, reach = $6, impressions = $7, views = $8, interactions = $9, captured_at = now()
         where id = $1`,
        [
          latest.id,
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
}

async function saveMetrics(targetId: string, businessId: string, metrics: PostMetrics): Promise<void> {
  const values = [
    metrics.likes,
    metrics.comments,
    metrics.shares,
    metrics.saves,
    metrics.reach,
    metrics.impressions,
    metrics.views,
    metrics.interactions,
  ];
  const latest = await sqlOne<{ id: string }>(
    "select id from post_metrics where post_target_id = $1 order by captured_at desc limit 1",
    [targetId],
  );
  if (latest) {
    await sql(
      `update post_metrics
       set likes = $2, comments = $3, shares = $4, saves = $5, reach = $6, impressions = $7, views = $8, interactions = $9, captured_at = now()
       where id = $1`,
      [latest.id, ...values],
    );
    return;
  }
  await sql(
    `insert into post_metrics
      (id, post_target_id, business_id, likes, comments, shares, saves, reach, impressions, views, interactions)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id("met"), targetId, businessId, ...values],
  );
}

/** Checks real posts again every few hours for a month, because likes keep arriving after a post goes out. */
export async function refreshLiveMetrics(): Promise<void> {
  const rows = await sql<{ target_id: string; business_id: string; platform: string; remote_id: string; social_account_id: string }>(
    `select t.id as target_id, t.business_id, t.platform, t.remote_id, t.social_account_id
     from post_targets t
     where t.status = 'published' and t.remote_id is not null and t.remote_id not like 'mock_%'
       and t.social_account_id is not null
       and t.platform in ('instagram', 'facebook', 'x')
       and t.published_at > now() - interval '30 days'
       and not exists (
         select 1 from post_metrics m where m.post_target_id = t.id and m.captured_at > now() - interval '6 hours'
       )
     order by random()
     limit 20`,
  );
  for (const row of rows) {
    if (!isPlatform(row.platform)) continue;
    const adapter = getAdapter(row.platform);
    if (adapter.mode !== "live") continue;
    try {
      const metrics = await adapter.fetchPostMetrics(row.remote_id, await usableAccessToken(row.social_account_id));
      await saveMetrics(row.target_id, row.business_id, metrics);
    } catch (error) {
      console.error("post results refresh failed", row.platform, error instanceof Error ? error.message : "unknown");
    }
  }
}
