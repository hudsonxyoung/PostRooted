import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { credentialsPresent, isPlatform, PLAN_LIMITS, PLATFORM_META, requestedMode } from "@/lib/platforms";

const SAMPLE_HANDLES: Record<string, string> = {
  instagram: "yourbrand",
  facebook: "yourbrand",
  tiktok: "yourbrand",
  google: "Your Business",
  linkedin: "your-business",
  x: "yourbrand",
};

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    if (ctx.business.plan_status !== "active") {
      return Response.json({ error: "Choose a plan before connecting accounts." }, { status: 402 });
    }
    const body = (await request.json().catch(() => null)) as { platform?: string; handle?: string } | null;
    const platform = body?.platform ?? "";
    if (!isPlatform(platform)) return Response.json({ error: "Unknown platform." }, { status: 400 });

    if (requestedMode(platform) === "live") {
      if (!credentialsPresent(platform)) {
        return Response.json({
          error: `${PLATFORM_META[platform].name} is not configured. Add its developer app keys before connecting a live account.`,
          notConfigured: true,
        }, { status: 409 });
      }
      return Response.json({ ok: true, oauth: true, url: `/api/oauth/${platform}/start` });
    }

    const existing = await sqlOne("select id from social_accounts where business_id = $1 and platform = $2", [
      ctx.business.id,
      platform,
    ]);
    if (existing) return Response.json({ ok: true });

    const count = await sqlOne<{ n: number }>(
      "select count(*)::int as n from social_accounts where business_id = $1",
      [ctx.business.id],
    );
    const limit = PLAN_LIMITS[ctx.business.plan ?? "starter"]?.accounts ?? 3;
    if ((count?.n ?? 0) >= limit) {
      return Response.json({ error: `The ${ctx.business.plan ?? "current"} plan includes ${limit} accounts.` }, { status: 402 });
    }

    const handle = (body?.handle?.trim() || SAMPLE_HANDLES[platform]).replace(/^@/, "").slice(0, 60);
    await sql(
      `insert into social_accounts
        (id, business_id, platform, handle, display_name, mode, status, external_id, followers)
       values ($1,$2,$3,$4,$5,'mock','connected',$6,$7)`,
      [id("acc"), ctx.business.id, platform, handle, ctx.business.name, `mock_${platform}`, 120],
    );
    return Response.json({ ok: true, mode: "mock" });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not connect the account." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    const body = (await request.json().catch(() => null)) as { platform?: string } | null;
    if (!body?.platform || !isPlatform(body.platform)) {
      return Response.json({ error: "Unknown platform." }, { status: 400 });
    }
    await sql("delete from social_accounts where business_id = $1 and platform = $2", [ctx.business.id, body.platform]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not disconnect." }, { status: 500 });
  }
}
