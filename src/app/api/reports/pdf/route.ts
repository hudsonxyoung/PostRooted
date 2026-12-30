import { plain } from "@/lib/plain";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { AuthError, requireBusiness } from "@/lib/auth";
import { accountSummaries } from "@/lib/account-analytics";
import { conversionBreakdown } from "@/lib/conversion-analytics";
import { businessEmailStats } from "@/lib/email";
import { businessTotals, funnel, formatMoney, formatNumber, formatPct } from "@/lib/queries";
import { sql } from "@/lib/db";
import { limitsFor } from "@/lib/plan-guard";

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const totals = await businessTotals(ctx.business.id, 7);
    const pipe = await funnel(ctx.business.id, 7);
    const email = await businessEmailStats(ctx.business.id, 7);
    const accounts = await accountSummaries(ctx.business.id, 7);
    const conversions = await conversionBreakdown(ctx.business.id, 7);
    const posts = await sql<{ caption: string; interactions: number }>(
      `select p.caption, coalesce(sum(m.interactions),0)::int as interactions
       from posts p
       join post_targets t on t.post_id = p.id
       left join post_metrics m on m.post_target_id = t.id
       where p.business_id = $1 and p.status = 'published' and p.published_at >= now() - interval '7 days'
       group by p.id
       order by interactions desc
       limit 5`,
      [ctx.business.id],
    );

    const pdf = await PDFDocument.create();
    const page = pdf.addPage([612, 792]);
    const font = await pdf.embedFont(StandardFonts.TimesRoman);
    const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
    const ink = rgb(0.12, 0.1, 0.09);
    let y = 740;
    const line = (text: string, size = 12, useBold = false) => {
      page.drawText(text.slice(0, 90), { x: 48, y, size, font: useBold ? bold : font, color: ink });
      y -= size + 8;
    };
    line(limitsFor(ctx).whiteLabel ? `${ctx.business.name} weekly report` : "PostRooted weekly report", 22, true);
    line(ctx.business.name, 14, true);
    line(`Last 7 days`, 11);
    y -= 8;
    line(`Impressions  ${formatNumber(totals.impressions)}`, 12);
    line(`Reach  ${formatNumber(totals.reach)}`, 12);
    line(`Interactions  ${formatNumber(totals.interactions)}`, 12);
    line(`Likes ${formatNumber(totals.likes)}   Comments ${formatNumber(totals.comments)}   Shares ${formatNumber(totals.shares)}   Saves ${formatNumber(totals.saves)}`, 11);
    y -= 8;
    line("Click to conversion", 14, true);
    line(`Clicks ${formatNumber(pipe.clicks)}   Conversions ${formatNumber(pipe.conversions)}   Rate ${formatPct(pipe.conversionRate)}`, 12);
    line(`Attributed value  ${formatMoney(pipe.valueCents)}`, 12);
    y -= 8;
    line("Email campaigns", 14, true);
    line(`Delivered ${formatNumber(email?.delivered ?? 0)}   Opens ${formatNumber(email?.opens ?? 0)}   Clicks ${formatNumber(email?.clicks ?? 0)}`, 12);
    line(`Bounces ${formatNumber(email?.bounces ?? 0)}   Unsubscribes ${formatNumber(email?.unsubscribes ?? 0)}`, 12);
    y -= 8;
    line("Accounts", 14, true);
    for (const account of accounts) {
      line(`${account.platform}  ${formatNumber(account.posts)} posts  ${formatNumber(account.reach)} reach  ${formatPct(account.engagement_rate)}`, 10);
    }
    y -= 8;
    line("Conversions", 14, true);
    line(`${formatNumber(conversions.totals.n)} conversions   ${formatMoney(conversions.totals.value)}`, 12);
    for (const row of conversions.byGoal.slice(0, 4)) {
      line(`${plain(row.label)}  ${formatNumber(row.n)}`, 10);
    }
    y -= 8;
    line("Top posts", 14, true);
    for (const post of posts) {
      line(`${formatNumber(post.interactions)}  ${post.caption}`, 10);
    }
    const bytes = await pdf.save();
    return new Response(Buffer.from(bytes), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${ctx.business.slug}-weekly.pdf"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Could not export PDF." }, { status: 500 });
  }
}
