import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { sqlOne } from "@/lib/db";

const KINDS = new Set(["purchase", "signup", "lead", "booking", "custom"]);

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { name?: string; kind?: string; valueCents?: number } | null;
    const name = body?.name?.trim().slice(0, 80) ?? "";
    const kind = body?.kind?.trim() ?? "custom";
    if (name.length < 2 || !KINDS.has(kind)) return Response.json({ error: "Name the goal and choose a type." }, { status: 400 });
    const limits = limitsFor(ctx);
    if (limits.goals != null) {
      const existing = await sqlOne<{ id: string }>("select id from conversion_goals where business_id = $1 and name = $2", [ctx.business.id, name]);
      const count = await sqlOne<{ n: number }>("select count(*)::int as n from conversion_goals where business_id = $1", [ctx.business.id]);
      if (!existing && (count?.n ?? 0) >= limits.goals) {
        return Response.json({ error: `The ${limits.label} plan includes ${limits.goals} conversion goal${limits.goals === 1 ? "" : "s"}. Upgrade on Billing for more.` }, { status: 402 });
      }
    }
    await sql(
      `insert into conversion_goals (id, business_id, name, kind, value_cents)
       values ($1, $2, $3, $4, $5)
       on conflict (business_id, name) do update set kind = excluded.kind, value_cents = excluded.value_cents`,
      [id("gol"), ctx.business.id, name, kind, Math.max(0, Math.min(Number(body?.valueCents ?? 0) || 0, 10_000_000))],
    );
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not save the goal." }, { status });
  }
}
