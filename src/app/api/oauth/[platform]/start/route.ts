import { NextResponse } from "next/server";
import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { authorizeUrl, createPkce, newOAuthState, oauthReady } from "@/lib/oauth";
import { isPlatform, requestedMode } from "@/lib/platforms";

export async function GET(_request: Request, context: { params: Promise<{ platform: string }> }) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    const { requireVerified } = await import("@/lib/verify");
    const blocked = await requireVerified(ctx);
    if (blocked) return blocked;
    if (ctx.role !== "owner" && ctx.role !== "admin") {
      return NextResponse.json({ error: "Only owners and admins can connect accounts." }, { status: 403 });
    }
    const { platform } = await context.params;
    if (!isPlatform(platform)) return NextResponse.json({ error: "Unknown platform." }, { status: 400 });
    if (requestedMode(platform) !== "live") {
      return NextResponse.redirect(new URL("/app/accounts", _request.url));
    }
    const readyState = oauthReady(platform);
    if (!readyState.ok) {
      return NextResponse.redirect(new URL(`/app/accounts?notice=${encodeURIComponent(readyState.reason ?? "Not configured")}`, _request.url));
    }
    const state = newOAuthState();
    const pkce = platform === "x" ? createPkce() : null;
    await sql(
      `insert into oauth_states (state, business_id, user_id, platform, code_verifier, expires_at)
       values ($1,$2,$3,$4,$5, now() + interval '15 minutes')`,
      [state, ctx.business.id, ctx.user.id, platform, pkce?.verifier ?? null],
    );
    return NextResponse.redirect(authorizeUrl(platform, state, pkce?.challenge));
  } catch (error) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not start the connection." }, { status: 500 });
  }
}
