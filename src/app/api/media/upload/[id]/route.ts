import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { saveMedia } from "@/lib/media-store";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    const { id } = await context.params;
    const upload = await sqlOne<{ id: string }>("select id from media_uploads where id = $1 and business_id = $2", [id, ctx.business.id]);
    if (!upload) return Response.json({ error: "Upload not found." }, { status: 404 });
    const idx = Number(new URL(request.url).searchParams.get("idx") ?? "");
    if (!Number.isInteger(idx) || idx < 0 || idx > 200) return Response.json({ error: "Invalid chunk." }, { status: 400 });
    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 3 * 1024 * 1024) return Response.json({ error: "Chunk is too large." }, { status: 400 });
    await sql(
      `insert into media_upload_chunks (upload_id, idx, bytes) values ($1,$2,$3)
       on conflict (upload_id, idx) do update set bytes = excluded.bytes`,
      [id, idx, bytes],
    );
    await sql("update media_uploads set received = received + $2 where id = $1", [id, bytes.length]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not store that chunk." }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    const { id } = await context.params;
    const upload = await sqlOne<{ filename: string; source: string }>(
      "select filename, source from media_uploads where id = $1 and business_id = $2",
      [id, ctx.business.id],
    );
    if (!upload) return Response.json({ error: "Upload not found." }, { status: 404 });
    const chunks = await sql<{ bytes: Buffer | Uint8Array }>(
      "select bytes from media_upload_chunks where upload_id = $1 order by idx asc",
      [id],
    );
    const bytes = Buffer.concat(chunks.map((chunk) => Buffer.from(chunk.bytes)));
    if (bytes.length > 200 * 1024 * 1024) return Response.json({ error: "Media must be 200 MB or smaller." }, { status: 400 });
    const { limitsFor, storageUsed } = await import("@/lib/plan-guard");
    if ((await storageUsed(ctx.business.id)) + bytes.length > limitsFor(ctx).storageBytes) {
      return Response.json({ error: "This plan's media storage is full. Upgrade on Billing for more space." }, { status: 402 });
    }
    const { userIsVerified, UNVERIFIED_UPLOAD_BYTES } = await import("@/lib/verify");
    if (!ctx.demo && !(await userIsVerified(ctx.user.id)) && (await storageUsed(ctx.business.id)) + bytes.length > UNVERIFIED_UPLOAD_BYTES) {
      return Response.json({ error: "Verify your email before uploading more than 5 MB." }, { status: 403 });
    }
    const meta = (await request.json().catch(() => ({}))) as { durationMs?: number; width?: number; height?: number };
    const saved = await saveMedia({
      businessId: ctx.business.id,
      filename: upload.filename,
      bytes,
      source: upload.source,
      durationMs: meta.durationMs ?? null,
      width: meta.width ?? null,
      height: meta.height ?? null,
    });
    await sql("delete from media_upload_chunks where upload_id = $1", [id]);
    await sql("delete from media_uploads where id = $1", [id]);
    return Response.json(saved);
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    const message = error instanceof Error ? error.message : "Could not finish the upload.";
    return Response.json({ error: message }, { status: 400 });
  }
}
