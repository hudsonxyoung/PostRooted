import { AuthError, currentUser, requireBusiness } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { requireActivePlan } from "@/lib/plan-access";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await context.params;
  let businessId = "";
  try {
    const ctx = await requireBusiness();
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    businessId = ctx.business.id;
  } catch (error) {
    if (error instanceof AuthError) return new Response("Sign in required", { status: 401 });
    throw error;
  }
  const media = await sqlOne<{ thumb_mime: string | null; thumb_bytes: Buffer | Uint8Array | null }>(
    `select thumb_mime, thumb_bytes from media_assets where id = $1 and business_id = $2`,
    [id, businessId],
  );
  if (!media?.thumb_bytes || media.thumb_mime !== "image/jpeg") return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(media.thumb_bytes), {
    headers: {
      "content-type": "image/jpeg",
      "x-content-type-options": "nosniff",
      "cache-control": "private, max-age=3600",
    },
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await context.params;
  try {
    const ctx = await requireBusiness();
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: "Sign in required" }, { status: 401 });
    throw error;
  }
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const media = await sqlOne<{ id: string }>(
    `select m.id from media_assets m
     join memberships mem on mem.business_id = m.business_id
     where m.id = $1 and mem.user_id = $2`,
    [id, user.id],
  );
  if (!media) return Response.json({ error: "Not found" }, { status: 404 });
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length < 20 || bytes.length > 400_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return Response.json({ error: "Thumbnail must be a JPEG." }, { status: 400 });
  }
  const meta = new URL(request.url).searchParams;
  await sql(
    `update media_assets
     set thumb_mime = 'image/jpeg', thumb_bytes = $2,
         duration_ms = coalesce($3, duration_ms),
         width = coalesce($4, width),
         height = coalesce($5, height)
     where id = $1`,
    [id, bytes, Number(meta.get("durationMs") || "") || null, Number(meta.get("width") || "") || null, Number(meta.get("height") || "") || null],
  );
  return Response.json({ ok: true });
}
