import { ready } from "@/lib/db";
import { consumeVerification } from "@/lib/verify";

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim() ?? "";
  if (!token || !(await consumeVerification(token))) {
    return Response.json({ error: "That verification link is invalid or expired." }, { status: 400 });
  }
  return Response.json({ ok: true });
}
