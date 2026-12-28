import { assertOwnerControls, AuthError, requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { id, token } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { sqlOne } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertOwnerControls(ctx);
    if (ctx.role !== "owner" && ctx.role !== "admin") {
      return Response.json({ error: "Only owners and admins can invite teammates." }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as { email?: string; role?: string } | null;
    const email = body?.email?.trim().toLowerCase() ?? "";
    const role = body?.role === "admin" ? "admin" : "member";
    if (!email.includes("@")) return Response.json({ error: "Enter a valid email." }, { status: 400 });
    const limits = limitsFor(ctx);
    const seats = await sqlOne<{ n: number }>(
      "select count(*)::int as n from memberships where business_id = $1 and role <> 'demo'",
      [ctx.business.id],
    );
    const pending = await sqlOne<{ n: number }>(
      "select count(*)::int as n from invites where business_id = $1 and accepted_at is null",
      [ctx.business.id],
    );
    if ((seats?.n ?? 0) + (pending?.n ?? 0) >= limits.seats) {
      return Response.json({ error: `The ${limits.label} plan includes ${limits.seats} seat${limits.seats === 1 ? "" : "s"}. Upgrade on Billing to invite teammates.` }, { status: 402 });
    }
    const inviteToken = token(16);
    await sql(
      `insert into invites (id, business_id, email, role, token, invited_by)
       values ($1,$2,$3,$4,$5,$6)`,
      [id("inv"), ctx.business.id, email, role, inviteToken, ctx.user.id],
    );
    return Response.json({ ok: true, invitePath: `/invite/${inviteToken}` });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not create the invite." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const ctx = await requireBusiness();
    const body = (await request.json().catch(() => null)) as { token?: string } | null;
    void ctx;
    void body;
    return Response.json({ error: "Use the invite page to accept." }, { status: 400 });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not accept invite." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const ctx = await requireBusiness();
    const members = await sql(
      `select u.name, u.email, m.role
       from memberships m join users u on u.id = m.user_id
       where m.business_id = $1
       order by m.created_at`,
      [ctx.business.id],
    );
    const canManageInvites = ctx.role === "owner" || ctx.role === "admin";
    const invites = canManageInvites
      ? await sql(
          `select email, role, token, accepted_at from invites where business_id = $1 order by created_at desc`,
          [ctx.business.id],
        )
      : await sql(
          `select email, role, accepted_at from invites where business_id = $1 order by created_at desc`,
          [ctx.business.id],
        );
    return Response.json({ members, invites });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not load the team." }, { status: 500 });
  }
}
