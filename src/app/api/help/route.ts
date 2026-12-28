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
  return /postrooted|price|pricing|plan|cost|starter|growth|pro|demo|platform|instagram|facebook|tiktok|linkedin|google|privacy|terms|schedule|publish|analytic|report|team|signup|sign up|start|feature|bio|link|csv|pdf|account/i.test(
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

  const apiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  if (!apiKey) {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 280,
        messages: [
          {
            role: "system",
            content:
              "You are the PostRooted help assistant. Answer only from the facts below. If the answer is not in the facts, say you don't know and point to /signup, the read-only demo, or /privacy. Do not invent prices, customers, or features. Do not discuss other companies. Keep answers short.\n\n" +
              helpKnowledge(),
          },
          { role: "user", content: question },
        ],
      }),
    });
    const data = (await response.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
    const answer = data?.choices?.[0]?.message?.content?.trim();
    if (!response.ok || !answer) {
      return Response.json({ answer: cannedAnswer(question), source: "faq" });
    }
    return Response.json({ answer, source: "ai" });
  } catch {
    return Response.json({ answer: cannedAnswer(question), source: "faq" });
  }
}
