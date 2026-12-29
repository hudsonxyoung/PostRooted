import { createSession, setSessionCookie } from "@/lib/auth";
import { ready, sql } from "@/lib/db";
import { id } from "@/lib/ids";
import { allowHit, clientIp } from "@/lib/rate-limit";
import { DEMO_BUSINESS_ID, ensureDemoWorkspace } from "@/lib/seed";

const DEMO_PASSWORD_HASH = "demo-session-only:unused";

export async function POST(request: Request) {
  await ready();
  if (!(await allowHit(`demo-login:${clientIp(request)}`, 8, "10 minutes")) || !(await allowHit("demo-login", 40, "10 minutes"))) {
    return Response.json({ error: "Too many demo sessions. Try again in a few minutes." }, { status: 429 });
  }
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
