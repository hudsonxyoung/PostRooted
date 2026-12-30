import { ready } from "./db";
import { processEmailQueue } from "./email";
import { deliverOwnerRequests } from "./owner-requests";
import { publishDuePosts, refreshLiveMetrics, refreshMockMetrics } from "./publisher";
import { forgetOldHits } from "./rate-limit";
import { deliverScheduledReports } from "./report-delivery";
import { deliverWaitlistNews } from "./waitlist";

const state = globalThis as unknown as {
  postrootedScheduler?: ReturnType<typeof setInterval>;
  postrootedTick?: number;
};

function isProductionBuild(): boolean {
  return process.env.npm_lifecycle_event === "build" || process.env.NEXT_PHASE === "phase-production-build";
}

export function startScheduler(): void {
  if (isProductionBuild() || state.postrootedScheduler) return;
  const tick = async () => {
    try {
      await ready();
      await publishDuePosts();
      await processEmailQueue();
      const now = Date.now();
      if (!state.postrootedTick || now - state.postrootedTick > 10 * 60 * 1000) {
        state.postrootedTick = now;
        await refreshMockMetrics();
        await deliverScheduledReports();
        await deliverOwnerRequests();
        await deliverWaitlistNews();
        await forgetOldHits();
        await refreshLiveMetrics();
      }
    } catch (error) {
      console.error("scheduler tick failed", error instanceof Error ? error.message : "unknown");
    }
  };
  void tick();
  state.postrootedScheduler = setInterval(() => {
    void tick();
  }, 15000);
}
