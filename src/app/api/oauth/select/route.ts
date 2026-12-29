import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto-store";
import { saveConnectedAccount, type OAuthChoice } from "@/lib/oauth";
import { isPlatform } from "@/lib/platforms";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    await sql("delete from oauth_pending where expires_at < now()");
    const body = (await request.json().catch(() => null)) as { pending?: string; externalId?: string } | null;
    const pending = await sqlOne<{ platform: string; payload: string; expires_at: string; user_id: string }>(
      "select platform, payload, expires_at, user_id from oauth_pending where id = $1 and business_id = $2",
      [body?.pending ?? "", ctx.business.id],
    );
    if (!pending || pending.user_id !== ctx.user.id || new Date(pending.expires_at).getTime() < Date.now()) {
      return Response.json({ error: "That account choice expired. Connect again." }, { status: 400 });
    }
    if (!isPlatform(pending.platform)) return Response.json({ error: "Unknown platform." }, { status: 400 });
    const payload = await decryptSecret(pending.payload);
    if (!payload) return Response.json({ error: "That account choice expired. Connect again." }, { status: 400 });
    const choices = JSON.parse(payload) as OAuthChoice[];
    const choice = choices.find((item) => item.externalId === body?.externalId);
    if (!choice) return Response.json({ error: "Choose one of the returned accounts." }, { status: 400 });
    await saveConnectedAccount(ctx.business.id, pending.platform, choice);
    await sql("delete from oauth_pending where id = $1", [body?.pending ?? ""]);
    return Response.json({ ok: true, next: "/app/accounts" });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not save the account." }, { status: 500 });
  }
}
