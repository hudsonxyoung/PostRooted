import { currentUser } from "@/lib/auth";
import { ready, sql, sqlOne } from "@/lib/db";
import { cannedAnswer, HELP_FALLBACK, helpKnowledge } from "@/lib/help-knowledge";
import { id } from "@/lib/ids";
import { planLimits } from "@/lib/platforms";

const USER_LIMIT = 20;
const GLOBAL_AI_LIMIT = 120;

async function allow(key: string, limit: number): Promise<boolean> {
  await sql("delete from help_hits where created_at < now() - interval '10 minutes'");
  const row = await sqlOne<{ n: number }>(
    "select count(*)::int as n from help_hits where client_key = $1 and created_at >= now() - interval '10 minutes'",
    [key],
  );
  if ((row?.n ?? 0) >= limit) return false;
  await sql("insert into help_hits (id, client_key) values ($1, $2)", [id("hit"), key]);
  return true;
}

function onTopic(question: string): boolean {
  return /postrooted|price|pricing|plan|cost|starter|growth|pro|demo|platform|instagram|facebook|tiktok|linkedin|google|privacy|terms|schedule|publish|analytic|report|team|signup|sign up|start|feature|bio|link|csv|pdf|account|email|campaign|contact|unsubscribe|help|bakery|baker|restaurant|cafe|coffee|salon|spa|barber|shop|studio|business|menu|appointment|seat|storage|import|approval|ashlyn/i.test(
    question,
  );
}

export async function POST(request: Request) {
  await ready();
  const body = (await request.json().catch(() => null)) as { question?: string } | null;
  const question = body?.question?.trim() ?? "";
  if (question.length < 2 || question.length > 400) {
    return Response.json({ error: "Ask a short question about PostRooted." }, { status: 400 });
  }

  const user = await currentUser();
  const demoUser = user?.email.endsWith("@demo.invalid") ?? false;
  const clientKey = demoUser ? "demo:shared" : user ? `user:${user.id}` : "anon";
  if (!(await allow(clientKey, USER_LIMIT))) {
    return Response.json({ error: "Too many questions. Try again in a few minutes." }, { status: 429 });
  }
  if (!onTopic(question)) {
    return Response.json({ answer: HELP_FALLBACK, source: "fallback" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!apiKey || !user) {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }
  const membership = await sqlOne<{ plan: string | null; is_demo: boolean }>(
    `select b.plan, b.is_demo from memberships m join businesses b on b.id = m.business_id where m.user_id = $1 limit 1`,
    [user.id],
  );
  if (membership && !planLimits(membership.plan, membership.is_demo).ashlynAi) {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }
  if (!(await allow("ai:global", GLOBAL_AI_LIMIT))) {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }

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
    if (!response.ok || data?.stop_reason === "refusal" || !answer) {
      return Response.json({ answer: cannedAnswer(question), source: "faq" });
    }
    return Response.json({ answer, source: "ai" });
  } catch {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }
}
