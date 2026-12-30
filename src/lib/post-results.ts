import { bestTimes, type BestTimes, type PostResult } from "./best-times";
import { sql } from "./db";

/** Leaves out the last day, because a post is still collecting likes then. */
export async function loadBestTimes(businessId: string, timeZone: string): Promise<BestTimes> {
  const rows = await sql<PostResult>(
    `select t.post_id, t.platform, t.published_at, m.interactions, m.impressions
     from post_targets t
     join lateral (
       select interactions, impressions from post_metrics where post_target_id = t.id order by captured_at desc limit 1
     ) m on true
     where t.business_id = $1 and t.status = 'published'
       and t.published_at > now() - interval '365 days'
       and t.published_at < now() - interval '1 day'`,
    [businessId],
  );
  return bestTimes(rows, timeZone);
}
