import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id, shortCode } from "@/lib/ids";
import { isPlatform, type PlatformId } from "@/lib/platforms";
import { sniffMediaMime } from "@/lib/media-store";
import { limitsFor, postsThisMonth } from "@/lib/plan-guard";
import { safeHttpUrl } from "@/lib/urls";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireVerified } = await import("@/lib/verify");
    const blocked = await requireVerified(ctx);
    if (blocked) return blocked;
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
    const limits = limitsFor(ctx);
    if (limits.postsPerMonth != null && (await postsThisMonth(ctx.business.id)) >= limits.postsPerMonth) {
      return Response.json({ error: `This plan includes ${limits.postsPerMonth} scheduled posts a month. Upgrade on Billing for more.` }, { status: 402 });
    }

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
    const sampleId = String(form.get("sampleId") ?? "").trim();
    const sampleIds = form.getAll("sampleIds").map(String).filter(Boolean);
    const mediaIds = form.getAll("mediaIds").map(String).filter(Boolean).slice(0, 6);
    if (mediaIds.length) {
      const stored: string[] = [];
      for (const mediaIdValue of mediaIds) {
        const row = await sqlOne<{ id: string; mime: string }>(
          "select id, mime from media_assets where id = $1 and business_id = $2",
          [mediaIdValue, ctx.business.id],
        );
        if (!row) return Response.json({ error: "Choose media from this workspace library." }, { status: 400 });
        stored.push(row.id);
        mediaKind = row.mime.startsWith("video/") ? "video" : "image";
      }
      mediaId = stored[0] ?? null;
      form.set("storedMediaIds", stored.join(","));
    } else if (sampleId || sampleIds.length) {
      const { readFile } = await import("node:fs/promises");
      const { SAMPLE_LIBRARY } = await import("@/lib/sample-library");
      const chosen = (sampleIds.length ? sampleIds : [sampleId]).slice(0, 6);
      const stored: string[] = [];
      for (const sample of chosen) {
        const item = SAMPLE_LIBRARY.find((entry) => entry.id === sample);
        if (!item) return Response.json({ error: "Choose a sample from the library." }, { status: 400 });
        const bytes = await readFile(`public/samples/${item.file}`);
        const idValue = id("med");
        await sql(
          "insert into media_assets (id, business_id, filename, mime, bytes) values ($1,$2,$3,$4,$5)",
          [idValue, ctx.business.id, item.file, item.kind === "video" ? "video/mp4" : "image/jpeg", bytes],
        );
        stored.push(idValue);
      }
      mediaId = stored[0] ?? null;
      mediaKind = SAMPLE_LIBRARY.find((entry) => entry.id === chosen[0])?.kind ?? "image";
      form.set("storedMediaIds", stored.join(","));
    } else if (file instanceof File && file.size > 0) {
      if (file.size > 200 * 1024 * 1024) {
        return Response.json({ error: "Media must be 200 MB or smaller." }, { status: 400 });
      }
      const bytes = Buffer.from(await file.arrayBuffer());
      const { storageUsed } = await import("@/lib/plan-guard");
      if ((await storageUsed(ctx.business.id)) + bytes.length > limits.storageBytes) {
        return Response.json({ error: "This plan's media storage is full. Upgrade on Billing for more space." }, { status: 402 });
      }
      const mime = sniffMediaMime(bytes);
      if (!mime) {
        return Response.json({ error: "Upload a JPEG, PNG, GIF, WebP, MP4, MOV, or WebM file." }, { status: 400 });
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
      `insert into posts (id, business_id, author_id, caption, brief, media_id, media_kind, media_ids, cover_media_id, trim_start, trim_end, scheduled_at, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        postId,
        ctx.business.id,
        ctx.user.id,
        caption,
        brief || null,
        mediaId,
        mediaKind,
        String(form.get("storedMediaIds") ?? "") || null,
        String(form.get("coverSampleId") ?? "") || null,
        Number(form.get("trimStart") ?? 0) || 0,
        Number(form.get("trimEnd") ?? 0) || null,
        scheduledAt.toISOString(),
        limits.approvals && ctx.role === "member" ? "pending_approval" : "scheduled",
      ],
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

export async function DELETE(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    if (!body?.id) return Response.json({ error: "Choose a post to delete." }, { status: 400 });
    const post = await sqlOne<{ id: string }>("select id from posts where id = $1 and business_id = $2", [body.id, ctx.business.id]);
    if (!post) return Response.json({ error: "Post not found." }, { status: 404 });
    await sql("delete from post_metrics where post_target_id in (select id from post_targets where post_id = $1)", [post.id]);
    await sql("delete from post_targets where post_id = $1 and business_id = $2", [post.id, ctx.business.id]);
    await sql("update short_links set post_id = null where business_id = $1 and post_id = $2", [ctx.business.id, post.id]);
    await sql("delete from posts where id = $1 and business_id = $2", [post.id, ctx.business.id]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not delete the post." }, { status: 500 });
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

export type { PlatformId };
