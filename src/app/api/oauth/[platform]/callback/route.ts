import { NextResponse } from "next/server";
import { requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { exchangeCode, listChoices, saveConnectedAccount } from "@/lib/oauth";
import { isPlatform } from "@/lib/platforms";

export async function GET(request: Request, context: { params: Promise<{ platform: string }> }) {
  const { platform } = await context.params;
  const url = new URL(request.url);
  const code = url.searchParams.get("code") ?? "";
  const state = url.searchParams.get("state") ?? "";
  const fail = (message: string) => NextResponse.redirect(new URL(`/app/accounts?notice=${encodeURIComponent(message)}`, request.url));
  if (!isPlatform(platform) || !code || !state) return fail("The platform did not return a usable authorization.");

  const saved = await sqlOne<{
    business_id: string;
    user_id: string;
    platform: string;
    code_verifier: string | null;
    expires_at: string;
  }>("select business_id, user_id, platform, code_verifier, expires_at from oauth_states where state = $1", [state]);
  await sql("delete from oauth_states where state = $1", [state]);
  if (!saved || saved.platform !== platform || new Date(saved.expires_at).getTime() < Date.now()) {
    return fail("That connection request expired. Start again from Accounts.");
  }

  try {
    const ctx = await requireBusiness();
    if (ctx.business.id !== saved.business_id || ctx.user.id !== saved.user_id) {
      return fail("Sign in to the same workspace before finishing the connection.");
    }
    const tokens = await exchangeCode(platform, code, saved.code_verifier);
    const choices = await listChoices(platform, tokens);
    if (choices.length === 0) return fail("No publishable account was returned for this login.");
    if (choices.length === 1) {
      await saveConnectedAccount(ctx.business.id, platform, choices[0]);
      return NextResponse.redirect(new URL("/app/accounts?notice=Account%20connected", request.url));
    }
    const pendingId = id("oauth");
    await sql(
      `insert into oauth_pending (id, business_id, user_id, platform, payload, expires_at)
       values ($1,$2,$3,$4,$5, now() + interval '20 minutes')`,
      [pendingId, ctx.business.id, ctx.user.id, platform, JSON.stringify(choices)],
    );
    return NextResponse.redirect(new URL(`/app/oauth/select?pending=${pendingId}`, request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish the connection.";
    return fail(message.slice(0, 180));
  }
}
