import { ready } from "./db";
import { processEmailQueue } from "./email";
import { publishDuePosts, refreshMockMetrics } from "./publisher";
import { deliverScheduledReports } from "./report-delivery";

const state = globalThis as unknown as {
  sproutScheduler?: ReturnType<typeof setInterval>;
  sproutTick?: number;
};

function isProductionBuild(): boolean {
  return process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
}

export function startScheduler(): void {
  if (isProductionBuild() || state.sproutScheduler) return;
  const tick = async () => {
    try {
      await ready();
      await publishDuePosts();
      await processEmailQueue();
      const now = Date.now();
      if (!state.sproutTick || now - state.sproutTick > 10 * 60 * 1000) {
        state.sproutTick = now;
        await refreshMockMetrics();
        await deliverScheduledReports();
      }
    } catch (error) {
      console.error("scheduler tick failed", error instanceof Error ? error.message : "unknown");
    }
  };
  void tick();
  state.sproutScheduler = setInterval(() => {
    void tick();
  }, 15000);
}
