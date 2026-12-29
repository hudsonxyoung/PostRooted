import { assertCanImportMedia, AuthError, requireBusiness } from "@/lib/auth";
import { usableCloudToken } from "@/lib/cloud-oauth";

export async function GET() {
  try {
    const ctx = await requireBusiness();
    assertCanImportMedia(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    if (ctx.demo) return Response.json({ error: "Demo mode uses the sample picker." }, { status: 400 });
    const token = await usableCloudToken(ctx.business.id, "google-drive");
    if (!token) return Response.json({ error: "Connect Google Drive first." }, { status: 400 });
    const params = new URLSearchParams({
      pageSize: "40",
      fields: "files(id,name,mimeType)",
      q: "(mimeType contains 'image/' or mimeType contains 'video/') and trashed = false",
    });
    const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const body = (await response.json()) as { files?: { id?: string; name?: string; mimeType?: string }[] };
    if (!response.ok) return Response.json({ error: "Google Drive could not list files." }, { status: 502 });
    const files = (body.files ?? [])
      .filter((file) => file.id && file.name && file.mimeType)
      .map((file) => ({ id: file.id, name: file.name, mimeType: file.mimeType }));
    return Response.json({ files });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not open Google Drive." }, { status: 500 });
  }
}
