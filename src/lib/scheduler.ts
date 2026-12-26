import { ready } from "./db";
import { publishDuePosts, refreshMockMetrics } from "./publisher";

const state = globalThis as unknown as {
  sproutScheduler?: ReturnType<typeof setInterval>;
  sproutTick?: number;
};

export function startScheduler(): void {
  if (state.sproutScheduler) return;
  const tick = async () => {
    try {
      await ready();
      await publishDuePosts();
      const now = Date.now();
      if (!state.sproutTick || now - state.sproutTick > 10 * 60 * 1000) {
        state.sproutTick = now;
        await refreshMockMetrics();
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
