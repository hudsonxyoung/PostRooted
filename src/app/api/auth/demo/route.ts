import { createSession, setSessionCookie } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { DEMO_BUSINESS_ID, ensureDemoWorkspace } from "@/lib/seed";

const DEMO_PASSWORD_HASH = "demo-session-only:unused";

export async function POST(request: Request) {
  await ready();
  await sql("delete from help_hits where created_at < now() - interval '10 minutes'");
  const recent = await sqlOne<{ n: number }>(
    "select count(*)::int as n from help_hits where client_key = 'demo-login' and created_at >= now() - interval '10 minutes'",
  );
  if ((recent?.n ?? 0) >= 12) {
    return Response.json({ error: "Too many demo sessions. Try again in a few minutes." }, { status: 429 });
  }
  await sql("insert into help_hits (id, client_key) values ($1, 'demo-login')", [id("hit")]);
  await ensureDemoWorkspace();
  const userId = id("usr");
  await sql("insert into users (id, email, name, password_hash, is_demo) values ($1,$2,$3,$4,true)", [
    userId,
    `${userId}@demo.invalid`,
    "Demo visitor",
    DEMO_PASSWORD_HASH,
  ]);
  await sql("insert into memberships (business_id, user_id, role) values ($1,$2,'demo')", [
    DEMO_BUSINESS_ID,
    userId,
  ]);
  const session = await createSession(userId);
  await setSessionCookie(session);

  const contentType = request.headers.get("content-type") ?? "";
  const wantsHtml =
    contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data");
  if (wantsHtml) {
    return new Response(null, { status: 303, headers: { Location: "/app" } });
  }
  return Response.json({ ok: true, next: "/app" });
}
