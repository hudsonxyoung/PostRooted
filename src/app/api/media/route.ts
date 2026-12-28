import { AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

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
