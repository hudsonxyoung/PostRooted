import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as {
      goal?: string;
      valueCents?: number;
      linkId?: string;
      campaignId?: string;
      note?: string;
    } | null;
    const goal = body?.goal?.trim().slice(0, 80) ?? "";
    if (goal.length < 2) return Response.json({ error: "Choose a goal." }, { status: 400 });
    const link = body?.linkId
      ? await sqlOne<{ id: string; post_id: string | null }>("select id, post_id from short_links where id = $1 and business_id = $2", [
          body.linkId,
          ctx.business.id,
        ])
      : null;
    await sql(
      `insert into conversions (id, business_id, link_id, goal, value_cents, source, post_id, campaign_id, entry)
       values ($1, $2, $3, $4, $5, 'manual', $6, $7, 'manual')`,
      [
        id("cnv"),
        ctx.business.id,
        link?.id ?? null,
        goal,
        Math.max(0, Math.min(Number(body?.valueCents ?? 0) || 0, 10_000_000)),
        link?.post_id ?? null,
        body?.campaignId || null,
      ],
    );
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not record the conversion." }, { status });
  }
}
