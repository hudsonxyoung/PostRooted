import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { name?: string } | null;
    const name = body?.name?.trim() ?? "";
    if (name.length < 2) return Response.json({ error: "Name the list." }, { status: 400 });
    await sql("insert into email_lists (id, business_id, name) values ($1, $2, $3)", [id("lst"), ctx.business.id, name.slice(0, 80)]);
    return Response.json({ ok: true });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not create the list." }, { status });
  }
}
