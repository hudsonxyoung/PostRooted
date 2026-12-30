import { plain } from "@/lib/plain";
import { csvCell } from "@/lib/csv";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { accountSummaries } from "@/lib/account-analytics";
import { conversionBreakdown } from "@/lib/conversion-analytics";
import { businessEmailStats } from "@/lib/email";
import { routeError } from "@/lib/route-error";

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const rows = await sql<{
      caption: string;
      platform: string;
      published_at: string | null;
      likes: number;
      comments: number;
      shares: number;
      saves: number;
      reach: number;
      impressions: number;
      views: number;
      interactions: number;
    }>(
      `select p.caption, t.platform, t.published_at,
              coalesce(m.likes,0) as likes, coalesce(m.comments,0) as comments, coalesce(m.shares,0) as shares,
              coalesce(m.saves,0) as saves, coalesce(m.reach,0) as reach, coalesce(m.impressions,0) as impressions,
              coalesce(m.views,0) as views, coalesce(m.interactions,0) as interactions
       from post_targets t
       join posts p on p.id = t.post_id
       left join post_metrics m on m.post_target_id = t.id
       where t.business_id = $1 and t.status = 'published'
       order by t.published_at desc`,
      [ctx.business.id],
    );
    const header = ["Caption", "Platform", "Published", "Likes", "Comments", "Shares", "Saves", "Reach", "Impressions", "Views", "Interactions"];
    const lines = [
      header.join(","),
      ...rows.map((row) =>
        [
          row.caption,
          row.platform,
          row.published_at ? new Date(row.published_at).toISOString() : "",
          row.likes,
          row.comments,
          row.shares,
          row.saves,
          row.reach,
          row.impressions,
          row.views,
          row.interactions,
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const email = await businessEmailStats(ctx.business.id, 7);
    lines.push("");
    lines.push(["Emails delivered", "Email opens", "Email clicks", "Email bounces", "Email unsubscribes"].join(","));
    lines.push([email?.delivered ?? 0, email?.opens ?? 0, email?.clicks ?? 0, email?.bounces ?? 0, email?.unsubscribes ?? 0].map(csvCell).join(","));
    const accounts = await accountSummaries(ctx.business.id, 7);
    lines.push("");
    lines.push(["Account", "Platform", "Followers", "Growth", "Posts", "Reach", "Impressions", "Engagement rate", "Clicks"].join(","));
    for (const account of accounts) {
      lines.push([account.display_name, account.platform, account.followers, account.growth, account.posts, account.reach, account.impressions, account.engagement_rate.toFixed(4), account.clicks].map(csvCell).join(","));
    }
    const conversions = await conversionBreakdown(ctx.business.id, 7);
    lines.push("");
    lines.push(["Conversion goal", "Count", "Value in dollars"].join(","));
    for (const row of conversions.byGoal) {
      lines.push([plain(row.label), row.n, (row.value / 100).toFixed(2)].map(csvCell).join(","));
    }
    return new Response(lines.join("\n"), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${ctx.business.slug}-engagement.csv"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    return routeError(error, "Could not export CSV.");
  }
}
