import type { PlatformId } from "../platforms";
import type { AccountMetrics, PostMetrics, PublishInput, PublishResult, SocialAdapter } from "./types";

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { raw: text.slice(0, 400) };
  }
}

function requireToken(input: PublishInput): string {
  if (!input.accessToken) {
    throw new Error(`${input.platform} is set to live, but this account has no access token. Reconnect the account.`);
  }
  return input.accessToken;
}

function requireMediaUrl(input: PublishInput): string {
  if (!input.mediaUrl) {
    throw new Error(`${input.platform} needs a public media URL to publish this post.`);
  }
  return input.mediaUrl;
}

async function publishInstagram(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  const igUser = input.externalId;
  if (!igUser) throw new Error("Instagram account is missing its professional account id.");
  const mediaUrl = requireMediaUrl(input);
  const params = new URLSearchParams({ access_token: token, caption: input.caption });
  if (input.mediaKind === "video") {
    params.set("media_type", "REELS");
    params.set("video_url", mediaUrl);
  } else {
    params.set("image_url", mediaUrl);
  }
  const created = await fetch(`https://graph.facebook.com/v21.0/${igUser}/media`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: params,
  });
  const createdBody = await readJson(created);
  if (!created.ok || typeof createdBody.id !== "string") {
    throw new Error(`Instagram container failed: ${JSON.stringify(createdBody).slice(0, 280)}`);
  }
  if (input.mediaKind === "video") {
    for (let i = 0; i < 8; i += 1) {
      const statusRes = await fetch(
        `https://graph.facebook.com/v21.0/${createdBody.id}?fields=status_code&access_token=${encodeURIComponent(token)}`,
      );
      const statusBody = await readJson(statusRes);
      if (statusBody.status_code === "FINISHED") break;
      if (statusBody.status_code === "ERROR") throw new Error("Instagram could not process the video.");
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
  const published = await fetch(`https://graph.facebook.com/v21.0/${igUser}/media_publish`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ creation_id: createdBody.id, access_token: token }),
  });
  const publishedBody = await readJson(published);
  if (!published.ok || typeof publishedBody.id !== "string") {
    throw new Error(`Instagram publish failed: ${JSON.stringify(publishedBody).slice(0, 280)}`);
  }
  return {
    remoteId: publishedBody.id,
    remoteUrl: `https://www.instagram.com/p/${publishedBody.id}/`,
  };
}

async function publishFacebook(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  const pageId = input.externalId;
  if (!pageId) throw new Error("Facebook Page id is missing.");
  if (input.mediaKind === "image" && input.mediaUrl) {
    const response = await fetch(`https://graph.facebook.com/v21.0/${pageId}/photos`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        url: input.mediaUrl,
        caption: input.caption,
        access_token: token,
      }),
    });
    const body = await readJson(response);
    const remoteId = typeof body.post_id === "string" ? body.post_id : typeof body.id === "string" ? body.id : "";
    if (!response.ok || !remoteId) throw new Error(`Facebook photo failed: ${JSON.stringify(body).slice(0, 280)}`);
    return { remoteId, remoteUrl: `https://www.facebook.com/${remoteId}` };
  }
  if (input.mediaKind === "video" && input.mediaUrl) {
    const response = await fetch(`https://graph.facebook.com/v21.0/${pageId}/videos`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        file_url: input.mediaUrl,
        description: input.caption,
        access_token: token,
      }),
    });
    const body = await readJson(response);
    if (!response.ok || typeof body.id !== "string") {
      throw new Error(`Facebook video failed: ${JSON.stringify(body).slice(0, 280)}`);
    }
    return { remoteId: body.id, remoteUrl: `https://www.facebook.com/${pageId}/videos/${body.id}` };
  }
  const response = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ message: input.caption, access_token: token }),
  });
  const body = await readJson(response);
  if (!response.ok || typeof body.id !== "string") {
    throw new Error(`Facebook post failed: ${JSON.stringify(body).slice(0, 280)}`);
  }
  return { remoteId: body.id, remoteUrl: `https://www.facebook.com/${body.id}` };
}

async function publishTikTok(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  if (input.mediaKind !== "video") {
    throw new Error("TikTok publishing in this version posts video. Add a video before sending a live TikTok post.");
  }
  const videoUrl = requireMediaUrl(input);
  const response = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify({
      post_info: {
        title: input.caption.slice(0, 2200),
        privacy_level: "PUBLIC_TO_EVERYONE",
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
        brand_content_toggle: false,
        brand_organic_toggle: true,
      },
      source_info: {
        source: "PULL_FROM_URL",
        video_url: videoUrl,
      },
    }),
  });
  const body = await readJson(response);
  const data = body.data as { publish_id?: string } | undefined;
  if (!response.ok || !data?.publish_id) {
    throw new Error(`TikTok publish failed: ${JSON.stringify(body).slice(0, 280)}`);
  }
  return {
    remoteId: data.publish_id,
    remoteUrl: `https://www.tiktok.com/@${input.handle}`,
  };
}

async function publishGoogle(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  const parent = input.externalId;
  if (!parent) throw new Error("Google Business location name is missing (accounts/*/locations/*).");
  const payload: Record<string, unknown> = {
    languageCode: "en-US",
    summary: input.caption.slice(0, 1500),
    topicType: "STANDARD",
  };
  if (input.mediaUrl && input.mediaKind !== "none") {
    payload.media = [{ mediaFormat: input.mediaKind === "video" ? "VIDEO" : "PHOTO", sourceUrl: input.mediaUrl }];
  }
  const response = await fetch(`https://mybusiness.googleapis.com/v4/${parent}/localPosts`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const body = await readJson(response);
  if (!response.ok || typeof body.name !== "string") {
    throw new Error(`Google Business post failed: ${JSON.stringify(body).slice(0, 280)}`);
  }
  return {
    remoteId: body.name,
    remoteUrl: typeof body.searchUrl === "string" ? body.searchUrl : "https://business.google.com/",
  };
}

async function publishLinkedIn(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  const author = input.externalId;
  if (!author) throw new Error("LinkedIn author URN is missing.");
  const response = await fetch("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
      "Linkedin-Version": "202511",
    },
    body: JSON.stringify({
      author,
      commentary: input.caption,
      visibility: "PUBLIC",
      distribution: {
        feedDistribution: "MAIN_FEED",
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    }),
  });
  const remoteId = response.headers.get("x-restli-id") ?? "";
  if (!response.ok || !remoteId) {
    const body = await readJson(response);
    throw new Error(`LinkedIn post failed: ${JSON.stringify(body).slice(0, 280)}`);
  }
  return {
    remoteId,
    remoteUrl: `https://www.linkedin.com/feed/update/${encodeURIComponent(remoteId)}`,
  };
}

async function publishX(input: PublishInput): Promise<PublishResult> {
  const token = requireToken(input);
  let mediaIds: string[] | undefined;
  if (input.mediaBytes && input.mediaMime?.startsWith("image/")) {
    const form = new FormData();
    form.set("media", new Blob([new Uint8Array(input.mediaBytes)], { type: input.mediaMime }), "upload");
    form.set("media_category", "tweet_image");
    const upload = await fetch("https://api.x.com/2/media/upload", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: form,
    });
    const uploadBody = await readJson(upload);
    const data = uploadBody.data as { id?: string } | undefined;
    if (!upload.ok || !data?.id) {
      throw new Error(`X media upload failed: ${JSON.stringify(uploadBody).slice(0, 280)}`);
    }
    mediaIds = [data.id];
  }
  const response = await fetch("https://api.x.com/2/tweets", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      text: input.caption.slice(0, 280),
      ...(mediaIds ? { media: { media_ids: mediaIds } } : {}),
    }),
  });
  const body = await readJson(response);
  const data = body.data as { id?: string } | undefined;
  if (!response.ok || !data?.id) {
    throw new Error(`X post failed: ${JSON.stringify(body).slice(0, 280)}`);
  }
  return { remoteId: data.id, remoteUrl: `https://x.com/i/web/status/${data.id}` };
}

async function instagramMetrics(remoteId: string, token: string | null): Promise<PostMetrics> {
  if (!token) throw new Error("Missing Instagram token");
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${remoteId}/insights?metric=impressions,reach,saved,shares,likes,comments,views&access_token=${encodeURIComponent(token)}`,
  );
  const body = await readJson(response);
  if (!response.ok) throw new Error(`Instagram results failed: ${response.status}`);
  const rows = Array.isArray(body.data) ? (body.data as { name: string; values?: { value: number }[] }[]) : [];
  const value = (name: string) => rows.find((row) => row.name === name)?.values?.[0]?.value ?? 0;
  const likes = value("likes");
  const comments = value("comments");
  const shares = value("shares");
  const saves = value("saved");
  return {
    likes,
    comments,
    shares,
    saves,
    reach: value("reach"),
    impressions: value("impressions"),
    views: value("views"),
    interactions: likes + comments + shares + saves,
  };
}

async function facebookMetrics(remoteId: string, token: string | null): Promise<PostMetrics> {
  if (!token) throw new Error("Missing Facebook token");
  const response = await fetch(
    `https://graph.facebook.com/v21.0/${remoteId}?fields=shares,likes.summary(true),comments.summary(true),insights.metric(post_impressions,post_impressions_unique)&access_token=${encodeURIComponent(token)}`,
  );
  const body = await readJson(response);
  if (!response.ok) throw new Error(`Facebook results failed: ${response.status}`);
  const likes = Number((body.likes as { summary?: { total_count?: number } } | undefined)?.summary?.total_count ?? 0);
  const comments = Number((body.comments as { summary?: { total_count?: number } } | undefined)?.summary?.total_count ?? 0);
  const shares = Number((body.shares as { count?: number } | undefined)?.count ?? 0);
  const insights = (body.insights as { data?: { name: string; values?: { value: number }[] }[] } | undefined)?.data ?? [];
  const insight = (name: string) => insights.find((row) => row.name === name)?.values?.[0]?.value ?? 0;
  const impressions = insight("post_impressions");
  const reach = insight("post_impressions_unique");
  return {
    likes,
    comments,
    shares,
    saves: 0,
    reach,
    impressions,
    views: impressions,
    interactions: likes + comments + shares,
  };
}

async function xMetrics(remoteId: string, token: string | null): Promise<PostMetrics> {
  if (!token) throw new Error("Missing X token");
  const response = await fetch(
    `https://api.x.com/2/tweets/${remoteId}?tweet.fields=public_metrics`,
    { headers: { authorization: `Bearer ${token}` } },
  );
  const body = await readJson(response);
  if (!response.ok) throw new Error(`X results failed: ${response.status}`);
  const metrics = (body.data as { public_metrics?: Record<string, number> } | undefined)?.public_metrics ?? {};
  const likes = metrics.like_count ?? 0;
  const comments = metrics.reply_count ?? 0;
  const shares = (metrics.retweet_count ?? 0) + (metrics.quote_count ?? 0);
  const views = metrics.impression_count ?? 0;
  return {
    likes,
    comments,
    shares,
    saves: metrics.bookmark_count ?? 0,
    reach: views,
    impressions: views,
    views,
    interactions: likes + comments + shares + (metrics.bookmark_count ?? 0),
  };
}

async function genericAccount(followers: number): Promise<AccountMetrics> {
  return { followers };
}

export function createLiveAdapter(platform: PlatformId): SocialAdapter {
  return {
    platform,
    mode: "live",
    async publish(input) {
      switch (platform) {
        case "instagram":
          return publishInstagram(input);
        case "facebook":
          return publishFacebook(input);
        case "tiktok":
          return publishTikTok(input);
        case "google":
          return publishGoogle(input);
        case "linkedin":
          return publishLinkedIn(input);
        case "x":
          return publishX(input);
      }
    },
    async fetchPostMetrics(remoteId, accessToken) {
      switch (platform) {
        case "instagram":
          return instagramMetrics(remoteId, accessToken);
        case "facebook":
          return facebookMetrics(remoteId, accessToken);
        case "x":
          return xMetrics(remoteId, accessToken);
        default:
          return {
            likes: 0,
            comments: 0,
            shares: 0,
            saves: 0,
            reach: 0,
            impressions: 0,
            views: 0,
            interactions: 0,
          };
      }
    },
    async fetchAccountMetrics(externalId, accessToken, fallbackFollowers) {
      if (!accessToken || !externalId) return genericAccount(fallbackFollowers);
      try {
        if (platform === "instagram" || platform === "facebook") {
          const field = platform === "instagram" ? "followers_count" : "followers_count";
          const response = await fetch(
            `https://graph.facebook.com/v21.0/${externalId}?fields=${field}&access_token=${encodeURIComponent(accessToken)}`,
          );
          const body = await readJson(response);
          const followers = Number(body.followers_count ?? fallbackFollowers);
          return { followers: Number.isFinite(followers) ? followers : fallbackFollowers };
        }
        if (platform === "x") {
          const response = await fetch(`https://api.x.com/2/users/${externalId}?user.fields=public_metrics`, {
            headers: { authorization: `Bearer ${accessToken}` },
          });
          const body = await readJson(response);
          const followers = Number(
            (body.data as { public_metrics?: { followers_count?: number } } | undefined)?.public_metrics?.followers_count ??
              fallbackFollowers,
          );
          return { followers };
        }
      } catch {
        return genericAccount(fallbackFollowers);
      }
      return genericAccount(fallbackFollowers);
    },
  };
}
