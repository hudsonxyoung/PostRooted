import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";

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
    const lines = (await file.text()).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length < 2) return Response.json({ error: "The CSV needs a header and at least one row." }, { status: 400 });
    if (lines.length > 5001) return Response.json({ error: "Import 5,000 conversions or fewer at a time." }, { status: 400 });
    const header = lines[0].split(",").map((cell) => cell.trim().toLowerCase());
    const goalCol = header.indexOf("goal");
    const valueCol = header.indexOf("value_cents");
    const linkCol = header.indexOf("link_code");
    if (goalCol < 0) return Response.json({ error: "Include a goal column." }, { status: 400 });

    let imported = 0;
    for (const line of lines.slice(1)) {
      const cells = line.split(",").map((cell) => cell.trim());
      const goal = cells[goalCol]?.slice(0, 80) ?? "";
      if (goal.length < 2) continue;
      const code = linkCol >= 0 ? cells[linkCol] : "";
      const link = code
        ? await sqlOne<{ id: string; post_id: string | null }>("select id, post_id from short_links where business_id = $1 and code = $2", [
            ctx.business.id,
            code,
          ])
        : null;
      await sql(
        `insert into conversions (id, business_id, link_id, goal, value_cents, source, post_id, entry)
         values ($1, $2, $3, $4, $5, 'csv', $6, 'csv')`,
        [
          id("cnv"),
          ctx.business.id,
          link?.id ?? null,
          goal,
          Math.max(0, Math.min(Number(valueCol >= 0 ? cells[valueCol] : 0) || 0, 10_000_000)),
          link?.post_id ?? null,
        ],
      );
      imported += 1;
    }
    return Response.json({ imported });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not import conversions." }, { status });
  }
}
