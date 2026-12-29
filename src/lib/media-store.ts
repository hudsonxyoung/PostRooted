import { sql } from "./db";
import { id } from "./ids";

export function sniffMediaMime(bytes: Buffer): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (bytes.length >= 6) {
    const header = bytes.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") return "image/gif";
  }
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") {
    return "image/webp";
  }
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = bytes.subarray(8, 12).toString("ascii");
    if (brand.startsWith("qt")) return "video/quicktime";
    return "video/mp4";
  }
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  return null;
}

export function videoWarnings(input: { durationMs?: number | null; width?: number | null; height?: number | null; bytes: number }): string[] {
  const warnings: string[] = [];
  const seconds = (input.durationMs ?? 0) / 1000;
  const ratio = input.width && input.height ? input.width / input.height : null;
  if (seconds > 90) warnings.push("Instagram Reels are safest at 90 seconds or less.");
  if (seconds > 180) warnings.push("YouTube Shorts are limited to 3 minutes.");
  if (seconds > 600) warnings.push("TikTok clips over 10 minutes may be rejected.");
  if (input.bytes > 100 * 1024 * 1024) warnings.push("This file is over 100 MB. Some platforms reject large videos.");
  if (ratio && (ratio < 0.5 || ratio > 0.7)) warnings.push("Reels, TikTok, and Shorts work best at a 9:16 vertical frame.");
  return warnings;
}

export async function saveMedia(input: {
  businessId: string;
  filename: string;
  bytes: Buffer;
  source: string;
  durationMs?: number | null;
  width?: number | null;
  height?: number | null;
  thumb?: Buffer | null;
}): Promise<{ id: string; mime: string; warnings: string[] }> {
  const mime = sniffMediaMime(input.bytes);
  if (!mime) throw new Error("Use a JPEG, PNG, GIF, WebP, MP4, MOV, or WebM file.");
  if (input.bytes.length > 200 * 1024 * 1024) throw new Error("Media must be 200 MB or smaller.");
  const mediaId = id("med");
  await sql(
    `insert into media_assets
      (id, business_id, filename, mime, bytes, source, byte_size, duration_ms, width, height, thumb_mime, thumb_bytes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      mediaId,
      input.businessId,
      input.filename.slice(0, 180),
      mime,
      input.bytes,
      input.source,
      input.bytes.length,
      input.durationMs ?? null,
      input.width ?? null,
      input.height ?? null,
      input.thumb ? "image/jpeg" : null,
      input.thumb ?? null,
    ],
  );
  return {
    id: mediaId,
    mime,
    warnings: mime.startsWith("video/") ? videoWarnings({ durationMs: input.durationMs, width: input.width, height: input.height, bytes: input.bytes.length }) : [],
  };
}
