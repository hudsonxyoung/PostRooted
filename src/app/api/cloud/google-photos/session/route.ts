import { assertCanImportMedia, AuthError, requireBusiness } from "@/lib/auth";
import { usableCloudToken } from "@/lib/cloud-oauth";

export async function POST() {
  try {
    const ctx = await requireBusiness();
    assertCanImportMedia(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    if (ctx.demo) return Response.json({ error: "Demo mode uses the sample picker." }, { status: 400 });
    const token = await usableCloudToken(ctx.business.id, "google-photos");
    if (!token) return Response.json({ error: "Connect Google Photos first." }, { status: 400 });
    const response = await fetch("https://photospicker.googleapis.com/v1/sessions", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: "{}",
    });
    const body = (await response.json()) as { id?: string; pickerUri?: string; pollingConfig?: { pollInterval?: string; timeoutIn?: string } };
    if (!response.ok || !body.id || !body.pickerUri) {
      return Response.json({ error: "Google Photos could not start a picker session." }, { status: 502 });
    }
    return Response.json({ id: body.id, pickerUri: `${body.pickerUri}/autoclose`, pollingConfig: body.pollingConfig ?? null });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not start Google Photos." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertCanImportMedia(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    const sessionId = new URL(request.url).searchParams.get("id") ?? "";
    if (!sessionId) return Response.json({ error: "Missing session." }, { status: 400 });
    const token = await usableCloudToken(ctx.business.id, "google-photos");
    if (!token) return Response.json({ error: "Connect Google Photos first." }, { status: 400 });
    const sessionRes = await fetch(`https://photospicker.googleapis.com/v1/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const session = (await sessionRes.json()) as { mediaItemsSet?: boolean; pollingConfig?: { pollInterval?: string } };
    if (!session.mediaItemsSet) return Response.json({ ready: false, pollInterval: session.pollingConfig?.pollInterval ?? "2s" });
    const items: unknown[] = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({ sessionId, pageSize: "100" });
      if (pageToken) params.set("pageToken", pageToken);
      const listRes = await fetch(`https://photospicker.googleapis.com/v1/mediaItems?${params}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      const list = (await listRes.json()) as {
        mediaItems?: {
          id?: string;
          type?: string;
          mediaFile?: { baseUrl?: string; mimeType?: string; filename?: string; mediaFileMetadata?: { videoMetadata?: { processingStatus?: string } } };
        }[];
        nextPageToken?: string;
      };
      for (const item of list.mediaItems ?? []) {
        const video = item.type === "VIDEO";
        if (video && item.mediaFile?.mediaFileMetadata?.videoMetadata?.processingStatus && item.mediaFile.mediaFileMetadata.videoMetadata.processingStatus !== "READY") {
          continue;
        }
        items.push({
          source: "google-photos",
          filename: item.mediaFile?.filename || (video ? "google-photos-video.mp4" : "google-photos.jpg"),
          baseUrl: item.mediaFile?.baseUrl,
          mime: item.mediaFile?.mimeType,
          video,
        });
      }
      pageToken = list.nextPageToken ?? "";
    } while (pageToken);
    await fetch(`https://photospicker.googleapis.com/v1/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    }).catch(() => undefined);
    return Response.json({ ready: true, items });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not read the Google Photos selection." }, { status: 500 });
  }
}
