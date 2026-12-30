// Works out when a business's own posts did best. No industry averages, only its own results.

export type PostResult = {
  post_id: string;
  platform: string;
  published_at: string | Date;
  interactions: number;
  impressions: number;
};

export type BestTime = { hour: number; posts: number; stars: number };
export type BestTimes = { status: "ready" | "more-posts" | "more-variety"; posts: number; times: BestTime[] };

export const POSTS_NEEDED = 6;
const POSTS_PER_HOUR = 2;

export function hourIn(value: string | Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date(value)));
}

export function hourLabel(hour: number): string {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

export function bestTimes(results: PostResult[], timeZone: string): BestTimes {
  // A row with no numbers at all means the network has not reported on it, not that nobody saw it.
  const reported = results.filter((row) => row.interactions > 0 || row.impressions > 0);
  const platforms = new Map<string, number[]>();
  for (const row of reported) platforms.set(row.platform, [...(platforms.get(row.platform) ?? []), row.interactions]);
  const usual = new Map([...platforms].map(([platform, all]) => [platform, all.reduce((a, b) => a + b, 0) / all.length]));

  // Compare each post with that platform's usual result, so a big TikTok account does not drown out the rest.
  const posts = new Map<string, { hour: number; scores: number[] }>();
  for (const row of reported) {
    const average = usual.get(row.platform) ?? 0;
    if (!average) continue;
    const post = posts.get(row.post_id) ?? { hour: hourIn(row.published_at, timeZone), scores: [] };
    post.scores.push(row.interactions / average);
    posts.set(row.post_id, post);
  }
  if (posts.size < POSTS_NEEDED) return { status: "more-posts", posts: posts.size, times: [] };

  const hours = new Map<number, number[]>();
  for (const { hour, scores } of posts.values()) {
    hours.set(hour, [...(hours.get(hour) ?? []), scores.reduce((a, b) => a + b, 0) / scores.length]);
  }
  const tried = [...hours].filter(([, scores]) => scores.length >= POSTS_PER_HOUR);
  if (tried.length < 2) return { status: "more-variety", posts: posts.size, times: [] };

  const times = tried
    // Two average posts are mixed in, so one lucky post cannot take the top spot.
    .map(([hour, scores]) => ({ hour, posts: scores.length, score: (scores.reduce((a, b) => a + b, 0) + 2) / (scores.length + 2) }))
    .sort((a, b) => b.score - a.score || a.hour - b.hour)
    .filter((slot, index) => index === 0 || slot.score >= 1)
    .slice(0, 3)
    .map(({ hour, posts: count, score }) => ({ hour, posts: count, stars: score >= 1.25 ? 5 : score >= 1.1 ? 4 : 3 }));
  return { status: "ready", posts: posts.size, times };
}

/** The next time the clock reads this hour in the business's own time zone. */
export function nextAt(hour: number, timeZone: string, now: Date): Date {
  const step = 15 * 60 * 1000;
  let at = Math.floor(now.getTime() / step) * step + step;
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const wanted = `${String(hour).padStart(2, "0")}:00`;
  for (let i = 0; i < 4 * 49; i += 1, at += step) {
    if (clock.format(new Date(at)) === wanted) return new Date(at);
  }
  return new Date(at);
}
