import { createSession, setSessionCookie } from "@/lib/auth";
import { ready, sqlOne } from "@/lib/db";
import { DEMO_LOGIN } from "@/lib/seed";

export async function POST(request: Request) {
  await ready();
  const user = await sqlOne<{ id: string }>("select id from users where email = $1", [DEMO_LOGIN.email]);
  if (!user) return Response.json({ error: "Demo account is not ready." }, { status: 500 });
  const token = await createSession(user.id);
  await setSessionCookie(token);

  const contentType = request.headers.get("content-type") ?? "";
  const wantsHtml =
    contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data");
  if (wantsHtml) {
    return new Response(null, { status: 303, headers: { Location: "/app" } });
  }
  return Response.json({ ok: true, next: "/app" });
}
