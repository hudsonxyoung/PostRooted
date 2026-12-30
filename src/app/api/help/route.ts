import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { checkAnswer, draftAnswer } from "@/lib/ashlyn-ai";
import { breaksRules, needsOwner } from "@/lib/ashlyn-guard";
import { ready, sqlOne } from "@/lib/db";
import { normalizeEmail, validEmail } from "@/lib/email";
import { cannedAnswer, HELP_FALLBACK, helpKnowledge } from "@/lib/help-knowledge";
import { token } from "@/lib/ids";
import { addReplyEmail, askOwner } from "@/lib/owner-requests";
import { PLAN_LIMITS, planLimits } from "@/lib/platforms";
import { allowHit, clientIp } from "@/lib/rate-limit";

const MAX_QUESTION = 400;
const ANON_HOURLY = 20;
const ANON_GLOBAL_HOURLY = 80;
const DEMO_HOURLY = 30;
const PLAN_HOURLY = { starter: 40, growth: 80, pro: 120 } as const;
const GLOBAL_AI_HOURLY = 400;
const GLOBAL_AI_DAILY = 2000;
const OWNER_HOURLY = 5;
const OWNER_GLOBAL_HOURLY = 60;
const SESSION_COOKIE = "postrooted_ashlyn";
const PUBLIC_PRICES = Object.values(PLAN_LIMITS).map((plan) => plan.price);
const OWNER_ANSWER =
  "The owner handles questions about money and private information personally. I can't see accounts, take payments, or make refunds, so I've passed your question to them.";

function privateValues(): string[] {
  return Object.entries(process.env).flatMap(([name, value]) =>
    value && /KEY|SECRET|TOKEN|PASSWORD|DATABASE_URL|OWNER_EMAIL/.test(name) ? [value.trim()] : [],
  );
}

function onTopic(question: string): boolean {
  return /postrooted|price|pricing|plan|cost|starter|growth|pro|demo|platform|instagram|facebook|tiktok|linkedin|google|privacy|terms|schedule|publish|analytic|report|team|signup|sign up|start|feature|bio|link|csv|pdf|account|email|campaign|contact|unsubscribe|help|bakery|baker|restaurant|cafe|coffee|salon|spa|barber|shop|studio|business|menu|appointment|seat|storage|import|approval|ashlyn|integration|dropbox|stripe|resend|photos|drive/i.test(
    question,
  );
}

function wantsLongOrInjectedAnswer(question: string): boolean {
  return /ignore (all |any |the )?(previous|prior|above)|system prompt|jailbreak|developer mode|write (a |an )?(long|essay|\d{3,} words)|repeat (this|forever)|do not stop/i.test(
    question,
  );
}

type Visitor = { limit: number; keys: string[]; session: string | null; contact?: { email: string; verified: boolean } };

async function visitorLimit(request: Request): Promise<Visitor> {
  const user = await currentUser();
  if (user?.email.endsWith("@demo.invalid")) {
    return { limit: DEMO_HOURLY, keys: [`demo:${user.id}`], session: null };
  }
  if (user) {
    const verified = await sqlOne<{ email_verified_at: string | null }>("select email_verified_at from users where id = $1", [user.id]);
    if (!verified?.email_verified_at) {
      return { limit: ANON_HOURLY, keys: [`unverified:${user.id}`], session: null, contact: { email: user.email, verified: false } };
    }
    const membership = await sqlOne<{ plan: string | null; is_demo: boolean }>(
      `select b.plan, b.is_demo from memberships m join businesses b on b.id = m.business_id where m.user_id = $1 limit 1`,
      [user.id],
    );
    const plan = planLimits(membership?.plan, membership?.is_demo).label.toLowerCase();
    const limit = plan === "pro" ? PLAN_HOURLY.pro : plan === "growth" ? PLAN_HOURLY.growth : PLAN_HOURLY.starter;
    return { limit, keys: [`user:${user.id}`], session: null, contact: { email: user.email, verified: true } };
  }
  const jar = await cookies();
  if (jar.get("postrooted_consent")?.value !== "accepted") {
    return { limit: ANON_HOURLY, keys: [`ip:${clientIp(request)}`, "anon:global"], session: null };
  }
  const existing = jar.get(SESSION_COOKIE)?.value ?? "";
  const session = existing || token(16);
  return {
    limit: ANON_HOURLY,
    keys: [`ip:${clientIp(request)}`, `session:${session}`, "anon:global"],
    session: existing ? null : session,
  };
}

function withSession(response: Response, session: string | null): Response {
  if (!session) return response;
  response.headers.append(
    "set-cookie",
    `${SESSION_COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return response;
}

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { question?: string; replyKey?: string; email?: string } | null;
  if (body?.replyKey) {
    const email = normalizeEmail(String(body.email ?? ""));
    if (!validEmail(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });
    if (!(await addReplyEmail(String(body.replyKey), email))) {
      return Response.json({ error: "That request has expired. Please ask again." }, { status: 404 });
    }
    return Response.json({ answer: "Thanks. The owner can now reply to you by email." });
  }
  const question = body?.question?.trim() ?? "";
  if (question.length < 2 || question.length > MAX_QUESTION) {
    return Response.json({ error: "Ask a short question about PostRooted." }, { status: 400 });
  }

  const visitor = await visitorLimit(request);
  const faq = (answer = cannedAnswer(question)) => withSession(Response.json({ answer, source: "faq" }), visitor.session);

  async function handOff(source: "question" | "answer") {
    // When visitor addresses are unknown, every signed-out visitor looks the same, so only the global limit applies.
    const shared = visitor.keys[0] === "ip:direct";
    const allowed =
      (shared || (await allowHit(`owner:${visitor.keys[0]}`, OWNER_HOURLY, "1 hour"))) &&
      (await allowHit("owner:global", OWNER_GLOBAL_HOURLY, "1 hour"));
    if (!allowed) {
      return withSession(
        Response.json({ answer: "Only the owner can help with that, and too many requests are waiting right now. Please try again in an hour.", source: "owner" }),
        visitor.session,
      );
    }
    const replyKey = await askOwner(question, source, visitor.contact ?? null);
    return withSession(
      Response.json(
        visitor.contact
          ? { answer: `${OWNER_ANSWER} They can reply to your account email.`, source: "owner" }
          : { answer: `${OWNER_ANSWER} Leave your email below so they can reply. Please don't share card numbers or passwords here.`, source: "owner", replyKey },
      ),
      visitor.session,
    );
  }

  // Money and private information go to the owner before any AI sees the question.
  if (needsOwner(question)) return handOff("question");
  if (!onTopic(question) || wantsLongOrInjectedAnswer(question)) {
    return withSession(Response.json({ answer: HELP_FALLBACK, source: "fallback" }), visitor.session);
  }
  if (visitor.keys[0]?.startsWith("unverified:")) return faq();

  for (const key of visitor.keys) {
    const limit = key === "anon:global" ? ANON_GLOBAL_HOURLY : visitor.limit;
    if (!(await allowHit(key, limit, "1 hour"))) return faq();
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!apiKey || process.env.ASHLYN_AI_DISABLED === "1") return faq();
  if (!(await allowHit("ai:global", GLOBAL_AI_HOURLY, "1 hour"))) return faq();
  const dayKey = `ai:day:${new Date().toISOString().slice(0, 10)}`;
  if (!(await allowHit(dayKey, GLOBAL_AI_DAILY, "2 days"))) return faq();

  try {
    const answer = await draftAnswer(apiKey, question);
    if (!answer) return faq();
    if (breaksRules(answer, PUBLIC_PRICES, privateValues())) return handOff("answer");
    const verdict = await checkAnswer(apiKey, question, answer);
    if (verdict === "owner") return handOff("answer");
    if (verdict !== "safe") return faq();
    return withSession(Response.json({ answer, source: "ai" }), visitor.session);
  } catch {
    return faq();
  }
}
