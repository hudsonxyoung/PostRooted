import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";

export async function DELETE(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body?.id) return Response.json({ error: "Choose a list to remove." }, { status: 400 });
    await sql("update email_campaigns set list_id = null where business_id = $1 and list_id = $2", [ctx.business.id, body.id]);
    await sql("delete from email_list_members where business_id = $1 and list_id = $2", [ctx.business.id, body.id]);
    await sql("delete from email_lists where id = $1 and business_id = $2", [body.id, ctx.business.id]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not remove the list." }, { status: 500 });
  }
}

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
