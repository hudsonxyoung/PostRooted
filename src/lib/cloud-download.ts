import { sql } from "./db";
import { saveMedia } from "./media-store";
import { allowedDownloadHost } from "./cloud-import";
import { usableCloudToken } from "./cloud-oauth";

const MAX_BYTES = 200 * 1024 * 1024;

export type ImportItem = {
  source: "google-photos" | "google-drive" | "dropbox" | "demo";
  filename: string;
  url?: string;
  fileId?: string;
  baseUrl?: string;
  mime?: string;
  video?: boolean;
};

export async function downloadImportItem(businessId: string, item: ImportItem): Promise<{ id: string; warnings: string[] }> {
  if (item.source === "google-photos") {
    const token = await usableCloudToken(businessId, "google-photos");
    if (!token) throw new Error("Connect Google Photos before importing.");
    if (!item.baseUrl || !allowedDownloadHost(item.baseUrl)) throw new Error("That Google Photos item is missing a download URL.");
    const suffix = item.video ? "=dv" : "=d";
    const bytes = await streamDownload(`${item.baseUrl}${suffix}`, { authorization: `Bearer ${token}` });
    return saveMedia({ businessId, filename: item.filename, bytes, source: "google-photos" });
  }
  if (item.source === "google-drive") {
    const token = await usableCloudToken(businessId, "google-drive");
    if (!token) throw new Error("Connect Google Drive before importing.");
    if (!item.fileId) throw new Error("That Drive file is missing an id.");
    const bytes = await streamDownload(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(item.fileId)}?alt=media`,
      { authorization: `Bearer ${token}` },
    );
    return saveMedia({ businessId, filename: item.filename, bytes, source: "google-drive" });
  }
  if (item.source === "dropbox") {
    const token = await usableCloudToken(businessId, "dropbox");
    if (token && item.fileId) {
      const bytes = await streamDownload("https://content.dropboxapi.com/2/files/download", {
        authorization: `Bearer ${token}`,
        "Dropbox-API-Arg": JSON.stringify({ path: item.fileId }),
      }, "POST");
      return saveMedia({ businessId, filename: item.filename, bytes, source: "dropbox" });
    }
    if (!item.url || !allowedDownloadHost(item.url)) throw new Error("That Dropbox link is not a downloadable file URL.");
    const bytes = await streamDownload(item.url, {});
    return saveMedia({ businessId, filename: item.filename, bytes, source: "dropbox" });
  }
  throw new Error("Unknown import source.");
}

async function streamDownload(url: string, headers: Record<string, string>, method = "GET"): Promise<Buffer> {
  let current = url;
  let response: Response | null = null;
  for (let hop = 0; hop < 4; hop += 1) {
    if (!allowedDownloadHost(current) && !current.startsWith("https://www.googleapis.com/") && !current.startsWith("https://content.dropboxapi.com/")) {
      throw new Error("That download host is not allowed.");
    }
    response = await fetch(current, { method: hop === 0 ? method : "GET", headers, redirect: "manual" });
    if (response.status >= 300 && response.status < 400) {
      const next = response.headers.get("location");
      if (!next) throw new Error("The cloud file could not be downloaded.");
      current = new URL(next, current).toString();
      continue;
    }
    break;
  }
  if (!response || !response.ok || !response.body) throw new Error("The cloud file could not be downloaded.");
  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > MAX_BYTES) throw new Error("Media must be 200 MB or smaller.");
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}

export async function updateJob(id: string, patch: { received?: number; total?: number; status?: string; mediaIds?: string; warnings?: string; error?: string }) {
  await sql(
    `update cloud_import_jobs
     set received = coalesce($2, received),
         total = coalesce($3, total),
         status = coalesce($4, status),
         media_ids = coalesce($5, media_ids),
         warnings = coalesce($6, warnings),
         error = coalesce($7, error)
     where id = $1`,
    [id, patch.received ?? null, patch.total ?? null, patch.status ?? null, patch.mediaIds ?? null, patch.warnings ?? null, patch.error ?? null],
  );
}
