import { NextResponse } from "next/server";
import { requireBusiness } from "@/lib/auth";
import { saveCloudToken } from "@/lib/cloud-import";
import { exchangeCloudCode, isCloudProvider } from "@/lib/cloud-oauth";
import { sql, sqlOne } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ provider: string }> }) {
  const { provider } = await context.params;
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const fail = (message: string) => NextResponse.redirect(new URL(`/app/media?notice=${encodeURIComponent(message)}`, request.url));
  if (!isCloudProvider(provider) || !code || !state) return fail("The cloud library did not return a usable authorization.");

  const saved = await sqlOne<{ business_id: string; user_id: string; platform: string; expires_at: string }>(
    "select business_id, user_id, platform, expires_at from oauth_states where state = $1",
    [state],
  );
  await sql("delete from oauth_states where state = $1", [state]);
  if (!saved || saved.platform !== `cloud:${provider}` || new Date(saved.expires_at).getTime() < Date.now()) {
    return fail("That cloud connection expired. Start again from Media.");
  }
  try {
    const ctx = await requireBusiness();
    if (ctx.business.id !== saved.business_id || ctx.user.id !== saved.user_id) {
      return fail("Sign in to the same workspace before finishing the connection.");
    }
    const tokens = await exchangeCloudCode(provider, code);
    await saveCloudToken(ctx.business.id, provider, tokens.access, tokens.refresh, tokens.expiresIn);
    return NextResponse.redirect(new URL("/app/media?notice=Cloud%20library%20connected", request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish the cloud connection.";
    return fail(message.slice(0, 180));
  }
}
