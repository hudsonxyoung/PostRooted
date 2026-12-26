import { createSession, setSessionCookie, verifyPassword } from "@/lib/auth";
import { ready, sqlOne } from "@/lib/db";

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  if (!email || !password) {
    return Response.json({ error: "Email and password are required." }, { status: 400 });
  }
  const user = await sqlOne<{ id: string; password_hash: string; is_demo: boolean }>(
    "select id, password_hash, is_demo from users where email = $1",
    [email],
  );
  if (!user || user.is_demo || !verifyPassword(password, user.password_hash)) {
    return Response.json({ error: "Those credentials do not match an account." }, { status: 401 });
  }
  const token = await createSession(user.id);
  await setSessionCookie(token);
  return Response.json({ ok: true });
}
