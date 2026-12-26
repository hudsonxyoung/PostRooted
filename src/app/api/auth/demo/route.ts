import { createSession, hashPassword, setSessionCookie } from "@/lib/auth";
import { ready, sql } from "@/lib/db";
import { id, token } from "@/lib/ids";
import { DEMO_BUSINESS_ID, ensureDemoWorkspace } from "@/lib/seed";

export async function POST(request: Request) {
  await ready();
  await ensureDemoWorkspace();
  const userId = id("usr");
  await sql("insert into users (id, email, name, password_hash, is_demo) values ($1,$2,$3,$4,true)", [
    userId,
    `${userId}@demo.invalid`,
    "Demo visitor",
    hashPassword(token(24)),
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
