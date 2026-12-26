import type { PlatformId } from "../platforms";
import type { AccountMetrics, PostMetrics, PublishInput, PublishResult, SocialAdapter } from "./types";

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function scaled(seed: string, min: number, max: number): number {
  const span = max - min;
  return min + (hash(seed) % (span + 1));
}

export function mockMetrics(remoteId: string, platform: PlatformId, ageHours: number): PostMetrics {
  const growth = Math.min(1, Math.max(0.15, ageHours / 72));
  const base = scaled(remoteId + platform, 40, 180);
  const impressions = Math.round(base * 18 * growth + scaled(remoteId, 200, 900));
  const reach = Math.round(impressions * (0.62 + (hash(remoteId) % 20) / 100));
  const views = platform === "tiktok" || platform === "instagram" ? Math.round(impressions * 0.84) : Math.round(impressions * 0.35);
  const likes = Math.round(impressions * 0.045 * growth);
  const comments = Math.round(likes * 0.12);
  const shares = Math.round(likes * 0.08);
  const saves = platform === "instagram" || platform === "tiktok" ? Math.round(likes * 0.18) : Math.round(likes * 0.04);
  const interactions = likes + comments + shares + saves;
  return { likes, comments, shares, saves, reach, impressions, views, interactions };
}

export function createMockAdapter(platform: PlatformId): SocialAdapter {
  return {
    platform,
    mode: "mock",
    async publish(input: PublishInput): Promise<PublishResult> {
      const remoteId = `mock_${platform}_${hash(input.caption + input.handle + Date.now()).toString(16)}`;
      return {
        remoteId,
        remoteUrl: `https://example.com/${platform}/${encodeURIComponent(input.handle)}/${remoteId}`,
      };
    },
    async fetchPostMetrics(remoteId: string): Promise<PostMetrics> {
      return mockMetrics(remoteId, platform, 48);
    },
    async fetchAccountMetrics(_externalId, _token, fallbackFollowers): Promise<AccountMetrics> {
      return { followers: fallbackFollowers };
    },
  };
}
