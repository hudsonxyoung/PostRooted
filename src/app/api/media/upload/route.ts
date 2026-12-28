import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json()) as { filename?: string; source?: string };
    const filename = String(body.filename ?? "upload").slice(0, 180);
    const source = body.source === "icloud" ? "icloud" : "upload";
    const uploadId = id("upl");
    await sql(
      "insert into media_uploads (id, business_id, filename, source) values ($1,$2,$3,$4)",
      [uploadId, ctx.business.id, filename, source],
    );
    return Response.json({ uploadId });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not start the upload." }, { status: 500 });
  }
}
