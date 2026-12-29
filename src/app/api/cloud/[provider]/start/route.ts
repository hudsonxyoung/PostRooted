import { NextResponse } from "next/server";
import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { newOAuthState } from "@/lib/oauth";
import { cloudAuthorizeUrl, cloudOauthReady, isCloudProvider } from "@/lib/cloud-oauth";
import { limitsFor } from "@/lib/plan-guard";

export async function GET(request: Request, context: { params: Promise<{ provider: string }> }) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) {
      return NextResponse.redirect(new URL("/app/billing", request.url));
    }
    if (!limitsFor(ctx).cloudImports) {
      return NextResponse.redirect(new URL("/app/media?notice=" + encodeURIComponent("Cloud imports are included on Growth and Pro."), request.url));
    }
    if (ctx.role !== "owner" && ctx.role !== "admin") {
      return NextResponse.json({ error: "Only owners and admins can connect cloud libraries." }, { status: 403 });
    }
    const { provider } = await context.params;
    if (!isCloudProvider(provider)) return NextResponse.json({ error: "Unknown cloud library." }, { status: 400 });
    const readyState = cloudOauthReady(provider);
    if (!readyState.ok) {
      return NextResponse.redirect(new URL(`/app/media?notice=${encodeURIComponent(readyState.reason ?? "Not configured")}`, request.url));
    }
    const state = newOAuthState();
    await sql(
      `insert into oauth_states (state, business_id, user_id, platform, expires_at)
       values ($1,$2,$3,$4, now() + interval '15 minutes')`,
      [state, ctx.business.id, ctx.user.id, `cloud:${provider}`],
    );
    return NextResponse.redirect(cloudAuthorizeUrl(provider, state));
  } catch (error) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not start the cloud connection." }, { status: 500 });
  }
}
