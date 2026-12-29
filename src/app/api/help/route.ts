import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { cannedAnswer, HELP_FALLBACK, helpKnowledge } from "@/lib/help-knowledge";
import { id, token } from "@/lib/ids";
import { planLimits } from "@/lib/platforms";

const MAX_QUESTION = 400;
const ANON_HOURLY = 20;
const DEMO_HOURLY = 30;
const PLAN_HOURLY = { starter: 40, growth: 80, pro: 120 } as const;
const GLOBAL_AI_HOURLY = 400;
const SESSION_COOKIE = "postrooted_ashlyn";

async function allow(key: string, limit: number): Promise<boolean> {
  await sql("delete from help_hits where created_at < now() - interval '2 hours'");
  const row = await sqlOne<{ n: number }>(
    "select count(*)::int as n from help_hits where client_key = $1 and created_at >= now() - interval '1 hour'",
    [key],
  );
  if ((row?.n ?? 0) >= limit) return false;
  await sql("insert into help_hits (id, client_key) values ($1, $2)", [id("hit"), key]);
  return true;
}

function onTopic(question: string): boolean {
  return /postrooted|price|pricing|plan|cost|starter|growth|pro|demo|platform|instagram|facebook|tiktok|linkedin|google|privacy|terms|schedule|publish|analytic|report|team|signup|sign up|start|feature|bio|link|csv|pdf|account|email|campaign|contact|unsubscribe|help|bakery|baker|restaurant|cafe|coffee|salon|spa|barber|shop|studio|business|menu|appointment|seat|storage|import|approval|ashlyn|integration|dropbox|stripe|resend|photos|drive/i.test(
    question,
  );
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

async function visitorLimit(request: Request): Promise<{ limit: number; keys: string[]; session: string | null }> {
  const user = await currentUser();
  if (user?.email.endsWith("@demo.invalid")) {
    return { limit: DEMO_HOURLY, keys: [`demo:${user.id}`], session: null };
  }
  if (user) {
    const membership = await sqlOne<{ plan: string | null; is_demo: boolean }>(
      `select b.plan, b.is_demo from memberships m join businesses b on b.id = m.business_id where m.user_id = $1 limit 1`,
      [user.id],
    );
    const plan = planLimits(membership?.plan, membership?.is_demo).label.toLowerCase();
    const limit = plan === "pro" ? PLAN_HOURLY.pro : plan === "growth" ? PLAN_HOURLY.growth : PLAN_HOURLY.starter;
    return { limit, keys: [`user:${user.id}`], session: null };
  }
  const jar = await cookies();
  const existing = jar.get(SESSION_COOKIE)?.value ?? "";
  const session = existing || token(16);
  return { limit: ANON_HOURLY, keys: [`ip:${clientIp(request)}`, `session:${session}`], session: existing ? null : session };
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
  const body = (await request.json().catch(() => null)) as { question?: string } | null;
  const question = body?.question?.trim() ?? "";
  if (question.length < 2 || question.length > MAX_QUESTION) {
    return Response.json({ error: "Ask a short question about PostRooted." }, { status: 400 });
  }

  const visitor = await visitorLimit(request);
  const faq = (answer = cannedAnswer(question)) => withSession(Response.json({ answer, source: "faq" }), visitor.session);

  if (!onTopic(question)) {
    return withSession(Response.json({ answer: HELP_FALLBACK, source: "fallback" }), visitor.session);
  }

  for (const key of visitor.keys) {
    if (!(await allow(key, visitor.limit))) return faq();
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!apiKey) return faq();
  if (!(await allow("ai:global", GLOBAL_AI_HOURLY))) return faq();

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2026-10-21",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-5-5",
        max_tokens: 500,
        thinking: { type: "disabled" },
        system:
          "You are Ashlyn, PostRooted's assistant. Introduce yourself as Ashlyn, PostRooted's assistant, when relevant. You are not a human and must not claim to be one. Be warm, specific, and useful. Answer from the facts below. For use-case questions such as how PostRooted would help a bakery, restaurant, salon, or other local business, apply those real features to that business with concrete examples. Do not invent features, prices, customers, results, integrations, or policies. If a detail is not in the facts, say so plainly and point to /signup, the read-only demo, or /privacy. Do not discuss other companies. Keep answers short.\n\n" +
          helpKnowledge(),
        messages: [{ role: "user", content: question }],
      }),
    });
    const data = (await response.json().catch(() => null)) as {
      stop_reason?: string;
      content?: { type?: string; text?: string }[];
    } | null;
    const answer = data?.content
      ?.filter((part) => part.type === "text" && part.text)
      .map((part) => part.text?.trim())
      .filter(Boolean)
      .join("\n")
      .trim();
    if (!response.ok || data?.stop_reason === "refusal" || !answer) return faq();
    return withSession(Response.json({ answer, source: "ai" }), visitor.session);
  } catch {
    return faq();
  }
}
