import { cannedAnswer, HELP_FALLBACK, helpKnowledge } from "@/lib/help-knowledge";

const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function allow(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

function onTopic(question: string): boolean {
  return /postrooted|price|pricing|plan|cost|starter|growth|pro|demo|platform|instagram|facebook|tiktok|linkedin|google|privacy|terms|schedule|publish|analytic|report|team|signup|sign up|start|feature|bio|link|csv|pdf|account|email|campaign|contact|unsubscribe|help|bakery|baker|restaurant|cafe|coffee|salon|spa|barber|shop|studio|business|menu|appointment/i.test(
    question,
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { question?: string } | null;
  const question = body?.question?.trim() ?? "";
  if (question.length < 2 || question.length > 400) {
    return Response.json({ error: "Ask a short question about PostRooted." }, { status: 400 });
  }
  if (!allow(clientKey(request))) {
    return Response.json({ error: "Too many questions. Try again in a few minutes." }, { status: 429 });
  }
  if (!onTopic(question)) {
    return Response.json({ answer: HELP_FALLBACK, source: "fallback" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  if (!apiKey) {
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
