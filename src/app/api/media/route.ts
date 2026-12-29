import { AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function DELETE(request: Request) {
  try {
    const ctx = await requireBusiness();
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body?.id) return Response.json({ error: "Choose a file to delete." }, { status: 400 });
    await sql("update posts set media_id = null where business_id = $1 and media_id = $2", [ctx.business.id, body.id]);
    await sql("update posts set cover_media_id = null where business_id = $1 and cover_media_id = $2", [ctx.business.id, body.id]);
    await sql("delete from media_assets where business_id = $1 and id = $2", [ctx.business.id, body.id]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not delete that file." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const rows = await sql<{
      id: string;
      filename: string;
      mime: string;
      source: string;
      byte_size: number | null;
      duration_ms: number | null;
      width: number | null;
      height: number | null;
    }>(
      `select id, filename, mime, source, byte_size, duration_ms, width, height
       from media_assets where business_id = $1
       order by created_at desc
       limit 80`,
      [ctx.business.id],
    );
    return Response.json({ media: rows });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not load the media library." }, { status: 500 });
  }
}
