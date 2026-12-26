import type { PlatformId } from "../platforms";

export type PublishInput = {
  platform: PlatformId;
  caption: string;
  mediaUrl: string | null;
  mediaKind: "image" | "video" | "none";
  mediaBytes: Buffer | null;
  mediaMime: string | null;
  accessToken: string | null;
  externalId: string | null;
  handle: string;
};

export type PublishResult = {
  remoteId: string;
  remoteUrl: string;
};

export type PostMetrics = {
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  reach: number;
  impressions: number;
  views: number;
  interactions: number;
};

export type AccountMetrics = {
  followers: number;
};

export interface SocialAdapter {
  platform: PlatformId;
  mode: "mock" | "live";
  publish(input: PublishInput): Promise<PublishResult>;
  fetchPostMetrics(remoteId: string, accessToken: string | null): Promise<PostMetrics>;
  fetchAccountMetrics(externalId: string | null, accessToken: string | null, fallbackFollowers: number): Promise<AccountMetrics>;
}
