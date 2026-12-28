import { createSession, hashPassword, setSessionCookie, currentUser } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { planLimits } from "@/lib/platforms";

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as {
    token?: string;
    name?: string;
    password?: string;
  } | null;
  const inviteToken = body?.token?.trim() ?? "";
  const invite = await sqlOne<{
    id: string;
    business_id: string;
    email: string;
    role: string;
    accepted_at: string | null;
  }>("select id, business_id, email, role, accepted_at from invites where token = $1", [inviteToken]);
  if (!invite || invite.accepted_at) {
    return Response.json({ error: "This invite is invalid or already used." }, { status: 400 });
  }
  const demoBusiness = await sqlOne<{ is_demo: boolean }>("select is_demo from businesses where id = $1", [
    invite.business_id,
  ]);
  if (demoBusiness?.is_demo) {
    return Response.json({ error: "The demo workspace does not accept teammates." }, { status: 403 });
  }
  const planRow = await sqlOne<{ plan: string | null }>("select plan from businesses where id = $1", [invite.business_id]);
  const seats = await sqlOne<{ n: number }>(
    "select count(*)::int as n from memberships where business_id = $1 and role <> 'demo'",
    [invite.business_id],
  );
  if ((seats?.n ?? 0) >= planLimits(planRow?.plan).seats) {
    return Response.json({ error: "This workspace has no seats left on its current plan." }, { status: 402 });
  }

  const signedIn = await currentUser();
  let userId = signedIn?.id ?? null;
  if (signedIn && signedIn.email !== invite.email) {
    return Response.json({ error: "Sign in with the invited email address." }, { status: 403 });
  }
  if (!userId) {
    const name = body?.name?.trim() ?? "";
    const password = body?.password ?? "";
    if (name.length < 2 || password.length < 8) {
      return Response.json({ error: "Enter your name and a password of at least 8 characters." }, { status: 400 });
    }
    const existing = await sqlOne<{ id: string }>("select id from users where email = $1", [invite.email]);
    if (existing) {
      return Response.json({ error: "Sign in with the invited email, then open this invite again." }, { status: 401 });
    } else {
      userId = id("usr");
      await sql("insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)", [
        userId,
        invite.email,
        name,
        hashPassword(password),
      ]);
    }
  }

  await sql(
    `insert into memberships (business_id, user_id, role)
     values ($1,$2,$3)
     on conflict (business_id, user_id) do nothing`,
    [invite.business_id, userId, invite.role],
  );
  await sql("update invites set accepted_at = now() where id = $1", [invite.id]);
  if (!signedIn) {
    const session = await createSession(userId);
    await setSessionCookie(session);
  }
  return Response.json({ ok: true, next: "/app" });
}
