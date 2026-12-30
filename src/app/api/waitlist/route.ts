import { ready } from "@/lib/db";
import { normalizeEmail, validEmail } from "@/lib/email";
import { allowHit, clientIp } from "@/lib/rate-limit";
import { joinWaitlist } from "@/lib/waitlist";

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { email?: unknown; business?: unknown } | null;
  const email = normalizeEmail(typeof body?.email === "string" ? body.email : "");
  const business = typeof body?.business === "string" ? body.business.trim() : "";
  if (business.length < 2 || business.length > 80 || /[<>]/.test(business) || email.length > 200 || !validEmail(email)) {
    return Response.json({ error: "Enter your business name and a valid email." }, { status: 400 });
  }
  if (!(await allowHit(`waitlist:${clientIp(request)}`, 10, "1 hour")) || !(await allowHit("waitlist", 500, "1 hour"))) {
    return Response.json({ error: "Too many tries. Please wait an hour." }, { status: 429 });
  }
  await joinWaitlist(email, business);
  return Response.json({ ok: true });
}
