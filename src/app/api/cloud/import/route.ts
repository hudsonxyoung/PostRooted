import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { downloadImportItem, updateJob, type ImportItem } from "@/lib/cloud-download";
import { sql } from "@/lib/db";
import { id } from "@/lib/ids";
import { saveMedia } from "@/lib/media-store";
import { SAMPLE_LIBRARY } from "@/lib/sample-library";
import { readFile } from "node:fs/promises";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json()) as { items?: ImportItem[] };
    const items = (body.items ?? []).slice(0, 12);
    if (items.length === 0) return Response.json({ error: "Choose at least one photo or video." }, { status: 400 });
    const jobId = id("job");
    await sql(
      "insert into cloud_import_jobs (id, business_id, status, total) values ($1,$2,'running',$3)",
      [jobId, ctx.business.id, items.length],
    );
    void runImport(jobId, ctx.business.id, ctx.demo, items);
    return Response.json({ jobId });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not start the import." }, { status: 500 });
  }
}

async function runImport(jobId: string, businessId: string, demo: boolean, items: ImportItem[]) {
  const mediaIds: string[] = [];
  const warnings: string[] = [];
  try {
    for (const [index, item] of items.entries()) {
      if (demo || item.source === "demo") {
        const sample = SAMPLE_LIBRARY.find((entry) => entry.file === item.filename || entry.id === item.fileId);
        if (!sample) throw new Error("Choose a sample from the demo library.");
        const bytes = await readFile(`public/samples/${sample.file}`);
        const saved = await saveMedia({
          businessId,
          filename: sample.file,
          bytes,
          source: "demo",
        });
        mediaIds.push(saved.id);
        warnings.push(...saved.warnings);
      } else {
        const saved = await downloadImportItem(businessId, item);
        mediaIds.push(saved.id);
        warnings.push(...saved.warnings);
      }
      await updateJob(jobId, { received: index + 1, mediaIds: mediaIds.join(",") });
    }
    await updateJob(jobId, { status: "done", mediaIds: mediaIds.join(","), warnings: [...new Set(warnings)].join(" ") });
  } catch (error) {
    await updateJob(jobId, { status: "failed", error: error instanceof Error ? error.message : "Import failed." });
  }
}
