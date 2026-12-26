import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id, shortCode } from "@/lib/ids";
import { isPlatform, type PlatformId } from "@/lib/platforms";
import { safeHttpUrl } from "@/lib/urls";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    if (ctx.business.plan_status !== "active") {
      return Response.json({ error: "Choose a plan before scheduling posts." }, { status: 402 });
    }
    const form = await request.formData();
    const caption = String(form.get("caption") ?? "").trim();
    const brief = String(form.get("brief") ?? "").trim();
    const scheduledRaw = String(form.get("scheduledAt") ?? "").trim();
    const destination = String(form.get("destination") ?? "").trim();
    const platforms = form.getAll("platforms").map(String).filter(isPlatform);
    const file = form.get("media");
    if (caption.length < 2) return Response.json({ error: "Add a caption." }, { status: 400 });
    if (platforms.length === 0) return Response.json({ error: "Choose at least one platform." }, { status: 400 });

    const accounts = await sql<{ id: string; platform: string }>(
      "select id, platform from social_accounts where business_id = $1 and status = 'connected'",
      [ctx.business.id],
    );
    const connected = new Set(accounts.map((row) => row.platform));
    const missing = platforms.filter((platform) => !connected.has(platform));
    if (missing.length) {
      return Response.json({ error: `Connect ${missing.join(", ")} before posting there.` }, { status: 400 });
    }

    let mediaId: string | null = null;
    let mediaKind = "none";
    if (file instanceof File && file.size > 0) {
      if (file.size > 12 * 1024 * 1024) {
        return Response.json({ error: "Media must be 12 MB or smaller." }, { status: 400 });
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      const mime = sniffMediaMime(bytes);
      if (!mime) {
        return Response.json({ error: "Upload a JPEG, PNG, GIF, WebP, MP4, or WebM file." }, { status: 400 });
      }
      mediaId = id("med");
      mediaKind = mime.startsWith("video/") ? "video" : "image";
      await sql(
        "insert into media_assets (id, business_id, filename, mime, bytes) values ($1,$2,$3,$4,$5)",
        [mediaId, ctx.business.id, file.name.slice(0, 180), mime, bytes],
      );
    }

    const scheduledAt = scheduledRaw ? new Date(scheduledRaw) : new Date();
    if (Number.isNaN(scheduledAt.getTime())) {
      return Response.json({ error: "Choose a valid date and time." }, { status: 400 });
    }
    const postId = id("pst");
    await sql(
      `insert into posts (id, business_id, author_id, caption, brief, media_id, media_kind, scheduled_at, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [postId, ctx.business.id, ctx.user.id, caption, brief || null, mediaId, mediaKind, scheduledAt.toISOString(), "scheduled"],
    );
    for (const platform of platforms) {
      const account = accounts.find((row) => row.platform === platform);
      await sql(
        `insert into post_targets (id, post_id, business_id, platform, social_account_id, status)
         values ($1,$2,$3,$4,$5,'scheduled')`,
        [id("tgt"), postId, ctx.business.id, platform, account?.id ?? null],
      );
    }

    const safeDestination = destination ? safeHttpUrl(destination) : null;
    if (destination && !safeDestination) {
      return Response.json({ error: "Destination links must start with http:// or https://." }, { status: 400 });
    }
    if (safeDestination) {
      let code = shortCode();
      for (let i = 0; i < 5; i += 1) {
        const clash = await sqlOne("select id from short_links where code = $1", [code]);
        if (!clash) break;
        code = shortCode();
      }
      await sql(
        `insert into short_links (id, business_id, code, destination_url, label, post_id, source)
         values ($1,$2,$3,$4,$5,$6,'post')`,
        [id("lnk"), ctx.business.id, code, safeDestination, "Post link", postId],
      );
    }

    return Response.json({ ok: true, id: postId });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Could not save the post." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const posts = await sql(
      `select id, caption, status, scheduled_at, published_at, media_kind
       from posts where business_id = $1
       order by coalesce(scheduled_at, created_at) desc
       limit 100`,
      [ctx.business.id],
    );
    return Response.json({ posts });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not load posts." }, { status: 500 });
  }
}

function sniffMediaMime(bytes: Buffer): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (bytes.length >= 6) {
    const header = bytes.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "video/webm";
  }
  return null;
}

export type { PlatformId };
