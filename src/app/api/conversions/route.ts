import { attributeClick } from "@/lib/conversion-analytics";
import { readConversion, type ConversionInput } from "@/lib/conversion-input";
import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { allowHit, clientIp } from "@/lib/rate-limit";

const BUSINESS_PER_MINUTE = 300;
const VISITOR_PER_MINUTE = 60;

// Shops call this from their own websites. No cookies are used, so any site may ask.
const OPEN = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

type Outcome = "recorded" | "duplicate" | "unknown-key" | "busy";

async function record(request: Request, input: ConversionInput): Promise<Outcome> {
  await ready();
  const business = await sqlOne<{ id: string }>("select id from businesses where conversion_key = $1", [input.key]);
  if (!business) return "unknown-key";
  // Without a known visitor address every shop would share one limit, so each shop also has its own.
  const ip = clientIp(request);
  if (ip !== "direct" && !(await allowHit(`pixel:${ip}`, VISITOR_PER_MINUTE, "1 minute"))) return "busy";
  if (!(await allowHit(`pixel:${business.id}`, BUSINESS_PER_MINUTE, "1 minute"))) return "busy";

  const attributed = await attributeClick(business.id, input.clickId);
  const goalRow = await sqlOne<{ id: string; value_cents: number }>(
    "select id, value_cents from conversion_goals where business_id = $1 and name = $2",
    [business.id, input.goal],
  );
  const rows = await sql<{ id: string }>(
    `insert into conversions (id, business_id, link_id, click_id, goal, goal_id, value_cents, source, post_id, account_id, platform, campaign_id, order_id, entry)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pixel')
     on conflict (business_id, goal, order_id) where order_id is not null do nothing
     returning id`,
    [
      id("cnv"),
      business.id,
      attributed.linkId,
      input.clickId,
      input.goal,
      goalRow?.id ?? null,
      input.valueCents || goalRow?.value_cents || 0,
      attributed.source,
      attributed.postId,
      attributed.accountId,
      attributed.platform,
      input.campaignId,
      input.orderId,
    ],
  );
  return rows.length ? "recorded" : "duplicate";
}

/** The shop says its visitor agreed, or the visitor agreed on PostRooted itself (the sample shop). */
function trackingAllowed(request: Request, input: ConversionInput): boolean {
  return input.consent || (request.headers.get("cookie")?.includes("postrooted_consent=accepted") ?? false);
}

function reply(body: Record<string, unknown>, status = 200): Response {
  return Response.json(body, { status, headers: OPEN });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: OPEN });
}

export async function POST(request: Request) {
  const input = readConversion(await request.json().catch(() => null));
  if (!trackingAllowed(request, input)) {
    return reply({ error: "Conversion tracking is off until the visitor accepts it. Send consent: true once they have." }, 403);
  }
  if (!input.key) return reply({ error: "Missing conversion key." }, 400);
  try {
    const outcome = await record(request, input);
    if (outcome === "unknown-key") return reply({ error: "Unknown conversion key." }, 404);
    if (outcome === "busy") return reply({ error: "Too many conversion events." }, 429);
    return reply({ ok: true, duplicate: outcome === "duplicate" });
  } catch (error) {
    console.error("conversion failed", error instanceof Error ? error.message : "unknown");
    return reply({ error: "Could not record the conversion." }, 500);
  }
}

export async function GET(request: Request) {
  const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");
  const query = new URL(request.url).searchParams;
  const input = readConversion({
    key: query.get("key"),
    goal: query.get("goal"),
    clickId: query.get("click"),
    valueCents: query.get("value"),
    campaignId: query.get("campaign"),
    orderId: query.get("order"),
    consent: query.get("consent") === "1",
  });
  if (input.key && trackingAllowed(request, input)) {
    const outcome = await record(request, input);
    if (outcome === "busy") return new Response("Too many requests", { status: 429 });
  }
  return new Response(gif, { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
}
