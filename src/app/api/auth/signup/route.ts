import { createSession, hashPassword, setSessionCookie, uniqueSlug } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { id, token } from "@/lib/ids";
import { allowHit, clientIp } from "@/lib/rate-limit";
import { signupsOpen } from "@/lib/signups";
import { issueVerification } from "@/lib/verify";

export async function POST(request: Request) {
  if (!signupsOpen()) return Response.json({ error: "Sign-ups are not open yet. You can join the waitlist instead." }, { status: 403 });
  await ready();
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    email?: string;
    password?: string;
    business?: string;
  } | null;
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const business = body?.business?.trim() ?? "";
  if (!(await allowHit(`signup:${clientIp(request)}`, 5, "1 hour"))) {
    return Response.json({ error: "Too many sign-up attempts. Try again later." }, { status: 429 });
  }
  if (name.length < 2 || name.length > 80 || business.length < 2 || business.length > 80 || /[<>]/.test(name) || /[<>]/.test(business) || !email.includes("@") || password.length < 8) {
    return Response.json(
      { error: "Enter your name, business, a valid email, and a password of at least 8 characters." },
      { status: 400 },
    );
  }
  const existing = await sqlOne("select id from users where email = $1", [email]);
  if (existing) {
    return Response.json({ error: "An account with that email already exists." }, { status: 409 });
  }
  const userId = id("usr");
  const businessId = id("biz");
  const slug = await uniqueSlug(business);
  await sql("insert into users (id, email, name, password_hash) values ($1,$2,$3,$4)", [
    userId,
    email,
    name,
    hashPassword(password),
  ]);
  await sql(
    `insert into businesses (id, name, slug, conversion_key, report_token, plan_status)
     values ($1,$2,$3,$4,$5,'none')`,
    [businessId, business, slug, token(18), token(18)],
  );
  await sql("insert into memberships (business_id, user_id, role) values ($1,$2,'owner')", [businessId, userId]);
  await sql("insert into bio_pages (business_id, headline, bio) values ($1,$2,$3)", [
    businessId,
    business,
    "Links, hours, and the latest from our team.",
  ]);
  const verification = await issueVerification(userId, email);
  const session = await createSession(userId);
  await setSessionCookie(session);
  return Response.json({ ok: true, next: "/onboarding", verification });
}
