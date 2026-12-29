import { requireBusiness } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { routeError } from "@/lib/route-error";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireBusiness();
    const { id } = await context.params;
    const job = await sqlOne<{ status: string; received: string | number; total: string | number; media_ids: string | null; warnings: string | null; error: string | null }>(
      "select status, received, total, media_ids, warnings, error from cloud_import_jobs where id = $1 and business_id = $2",
      [id, ctx.business.id],
    );
    if (!job) return Response.json({ error: "Import not found." }, { status: 404 });
    return Response.json({
      status: job.status,
      received: Number(job.received),
      total: Number(job.total),
      mediaIds: job.media_ids ? job.media_ids.split(",").filter(Boolean) : [],
      warnings: job.warnings,
      error: job.error,
    });
  } catch (error) {
    return routeError(error, "Could not read import progress.");
  }
}
