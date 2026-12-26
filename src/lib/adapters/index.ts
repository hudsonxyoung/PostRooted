import { effectiveMode, type PlatformId } from "../platforms";
import { createLiveAdapter } from "./live";
import { createMockAdapter } from "./mock";
import type { SocialAdapter } from "./types";

export function getAdapter(platform: PlatformId): SocialAdapter {
  return effectiveMode(platform) === "live" ? createLiveAdapter(platform) : createMockAdapter(platform);
}

export type { SocialAdapter, PublishInput, PublishResult, PostMetrics } from "./types";
