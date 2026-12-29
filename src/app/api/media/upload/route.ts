import { assertWritable, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";
import { limitsFor, storageUsed } from "@/lib/plan-guard";
import { requireActivePlan } from "@/lib/plan-access";
import { requireVerified } from "@/lib/verify";
import { routeError } from "@/lib/route-error";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const blocked = requireActivePlan(ctx) ?? (await requireVerified(ctx));
    if (blocked) return blocked;
    const limits = limitsFor(ctx);
    const { userIsVerified, UNVERIFIED_UPLOAD_BYTES } = await import("@/lib/verify");
    if (!ctx.demo && !(await userIsVerified(ctx.user.id)) && (await storageUsed(ctx.business.id)) >= UNVERIFIED_UPLOAD_BYTES) {
      return Response.json({ error: "Verify your email before uploading more than 5 MB." }, { status: 403 });
    }
    if ((await storageUsed(ctx.business.id)) >= limits.storageBytes) {
      return Response.json({ error: `This plan's media storage is full. Upgrade on Billing for more space.` }, { status: 402 });
    }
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
    return routeError(error, "Could not start the upload.");
  }
}
