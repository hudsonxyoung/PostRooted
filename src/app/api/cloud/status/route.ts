import { AuthError, requireBusiness } from "@/lib/auth";
import { cloudConfigured } from "@/lib/cloud-import";
import { cloudConnected, cloudOauthReady } from "@/lib/cloud-oauth";

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const connected = ctx.demo
      ? { "google-photos": false, "google-drive": false, dropbox: false }
      : await cloudConnected(ctx.business.id);
    return Response.json({
      demo: ctx.demo,
      pickerKey: Boolean(process.env.GOOGLE_PICKER_API_KEY?.trim()),
      dropboxKey: process.env.DROPBOX_APP_KEY?.trim() ?? "",
      dropboxOauth: cloudOauthReady("dropbox").ok,
      providers: {
        "google-photos": { configured: cloudConfigured("google-photos") && cloudOauthReady("google-photos").ok, connected: connected["google-photos"], reason: cloudOauthReady("google-photos").reason ?? null },
        "google-drive": { configured: cloudOauthReady("google-drive").ok, connected: connected["google-drive"], reason: cloudOauthReady("google-drive").reason ?? null },
        dropbox: { configured: Boolean(process.env.DROPBOX_APP_KEY?.trim()), connected: connected.dropbox, reason: process.env.DROPBOX_APP_KEY?.trim() ? null : "Dropbox is not configured. Add DROPBOX_APP_KEY." },
      },
    });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not load cloud status." }, { status: 500 });
  }
}
