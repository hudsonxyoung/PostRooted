import { currentUser } from "@/lib/auth";
import { ready, sqlOne } from "@/lib/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await context.params;
  const user = await currentUser();
  if (!user) return new Response("Sign in required", { status: 401 });
  const media = await sqlOne<{ mime: string; bytes: Buffer | Uint8Array; business_id: string }>(
    `select m.mime, m.bytes, m.business_id
     from media_assets m
     join memberships mem on mem.business_id = m.business_id
     where m.id = $1 and mem.user_id = $2`,
    [id, user.id],
  );
  if (!media) return new Response("Not found", { status: 404 });
  const bytes = Buffer.from(media.bytes);
  const mime = media.mime.toLowerCase();
  const inlineImage = mime === "image/jpeg" || mime === "image/png" || mime === "image/gif" || mime === "image/webp" || mime === "image/svg+xml";
  const inlineVideo = mime === "video/mp4" || mime === "video/webm" || mime === "video/quicktime";
  return new Response(bytes, {
    headers: {
      "content-type": inlineImage || inlineVideo ? mime : "application/octet-stream",
      "content-disposition": inlineImage || inlineVideo ? "inline" : "attachment",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "cache-control": "private, max-age=3600",
    },
  });
}
