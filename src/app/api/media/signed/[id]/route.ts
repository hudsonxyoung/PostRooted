import { mediaSignatureValid } from "@/lib/crypto-store";
import { ready, sqlOne } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await context.params;
  const url = new URL(request.url);
  const expiresAt = Number(url.searchParams.get("exp") ?? "");
  const signature = url.searchParams.get("sig") ?? "";
  if (!(await mediaSignatureValid(id, expiresAt, signature))) {
    return new Response("Media link is invalid or expired", { status: 403 });
  }
  const media = await sqlOne<{ mime: string; bytes: Buffer | Uint8Array }>(
    "select mime, bytes from media_assets where id = $1",
    [id],
  );
  if (!media) return new Response("Not found", { status: 404 });
  const mime = media.mime.toLowerCase();
  const allowed = mime === "image/jpeg" || mime === "image/png" || mime === "image/gif" || mime === "image/webp" || mime === "video/mp4" || mime === "video/webm" || mime === "video/quicktime";
  return new Response(Buffer.from(media.bytes), {
    headers: {
      "content-type": allowed ? mime : "application/octet-stream",
      "x-content-type-options": "nosniff",
      "cache-control": "private, max-age=300",
    },
  });
}
