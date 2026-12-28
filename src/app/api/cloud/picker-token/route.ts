import { AuthError, requireBusiness } from "@/lib/auth";
import { usableCloudToken } from "@/lib/cloud-oauth";

export async function GET() {
  try {
    const ctx = await requireBusiness();
    if (ctx.demo) return Response.json({ error: "Demo mode uses the sample picker." }, { status: 400 });
    const token = await usableCloudToken(ctx.business.id, "google-drive");
    if (!token) return Response.json({ error: "Connect Google Drive first." }, { status: 400 });
    const apiKey = process.env.GOOGLE_PICKER_API_KEY?.trim() ?? "";
    if (!apiKey) return Response.json({ error: "Google Drive is not configured. Add GOOGLE_PICKER_API_KEY." }, { status: 400 });
    return Response.json({ token, apiKey });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not open Google Drive." }, { status: 500 });
  }
}
