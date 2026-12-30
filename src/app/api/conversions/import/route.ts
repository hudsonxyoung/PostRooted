import { createHash } from "node:crypto";
import { assertWritable, requireBusiness } from "@/lib/auth";
import { cents } from "@/lib/conversion-input";
import { sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { detailedRouteError } from "@/lib/route-error";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    if (!limitsFor(ctx).conversionImport) {
      return Response.json({ error: "CSV conversion import is included on Growth and Pro. Upgrade on Billing." }, { status: 402 });
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a CSV file." }, { status: 400 });
    if (file.size > 1_000_000) return Response.json({ error: "CSV must be 1 MB or smaller." }, { status: 400 });
    const content = await file.text();
    const fileId = createHash("sha256").update(content).digest("hex").slice(0, 24);
    const lines = content.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) return Response.json({ error: "The CSV needs a header and at least one row." }, { status: 400 });
    if (lines.length > 5001) return Response.json({ error: "Import 5,000 conversions or fewer at a time." }, { status: 400 });
    const header = lines[0].split(",").map((cell) => cell.trim().toLowerCase());
    const goalCol = header.indexOf("goal");
    const dollarCol = header.indexOf("value");
    const valueCol = header.indexOf("value_cents");
    const linkCol = header.findIndex((name) => name === "link" || name === "link_code");
    const orderCol = header.findIndex((name) => name === "order number" || name === "order_id");
    if (goalCol < 0) return Response.json({ error: "Include a goal column." }, { status: 400 });

    let imported = 0;
    let skipped = 0;
    for (const [index, line] of lines.slice(1).entries()) {
      const cells = line.split(",").map((cell) => cell.trim());
      const goal = cells[goalCol]?.slice(0, 80) ?? "";
      if (goal.length < 2) continue;
      const code = linkCol >= 0 ? cells[linkCol] : "";
      const link = code
        ? await sqlOne<{ id: string; post_id: string | null }>("select id, post_id from short_links where business_id = $1 and (code = $2 or lower(label) = lower($2)) order by (code = $2) desc, created_at desc limit 1", [
            ctx.business.id,
            code,
          ])
        : null;
      // Without an order number, the same row of the same file is treated as the same sale.
      const orderId = (orderCol >= 0 && cells[orderCol]?.slice(0, 120)) || `csv:${fileId}:${index}`;
      const added = await sql(
        `insert into conversions (id, business_id, link_id, goal, value_cents, source, post_id, order_id, entry)
         values ($1, $2, $3, $4, $5, 'csv', $6, $7, 'csv')
         on conflict (business_id, goal, order_id) where order_id is not null do nothing
         returning id`,
        [
          id("cnv"),
          ctx.business.id,
          link?.id ?? null,
          goal,
          cents(dollarCol >= 0 ? Math.round(Number((cells[dollarCol] ?? "").replace("$", "")) * 100) : valueCol >= 0 ? cells[valueCol] : 0),
          link?.post_id ?? null,
          orderId,
        ],
      );
      if (added.length) imported += 1;
      else skipped += 1;
    }
    return Response.json({ imported, skipped });
  } catch (error) {
    return detailedRouteError(error, "Could not import conversions.");
  }
}
