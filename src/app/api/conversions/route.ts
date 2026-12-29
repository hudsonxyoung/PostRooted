import { attributeClick } from "@/lib/conversion-analytics";
import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { allowHit, clientIp } from "@/lib/rate-limit";

async function record(request: Request, key: string, goal: string, clickId: string | null, valueCents: number, campaignId: string | null) {
  await ready();
  const business = await sqlOne<{ id: string }>("select id from businesses where conversion_key = $1", [key]);
  if (!business) return null;
  const attributed = await attributeClick(business.id, clickId);
  const goalRow = await sqlOne<{ id: string; value_cents: number }>(
    "select id, value_cents from conversion_goals where business_id = $1 and name = $2",
    [business.id, goal.slice(0, 80)],
  );
  const value = valueCents > 0 ? valueCents : goalRow?.value_cents ?? 0;
  await sql(
    `insert into conversions (id, business_id, link_id, click_id, goal, goal_id, value_cents, source, post_id, account_id, platform, campaign_id, entry)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pixel')`,
    [
      id("cnv"),
      business.id,
      attributed.linkId,
      clickId,
      goal.slice(0, 80),
      goalRow?.id ?? null,
      Math.max(0, Math.min(value, 10_000_000)),
      attributed.source,
      attributed.postId,
      attributed.accountId,
      attributed.platform,
      campaignId,
    ],
  );
  return business.id;
}

function trackingAllowed(request: Request): boolean {
  return request.headers.get("cookie")?.includes("postrooted_consent=accepted") ?? false;
}

export async function POST(request: Request) {
  if (!trackingAllowed(request)) return Response.json({ error: "Conversion tracking is off until optional cookies are accepted." }, { status: 403 });
  if (!(await allowHit(`pixel:${clientIp(request)}`, 60, "1 minute"))) {
    return Response.json({ error: "Too many conversion events." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as {
    key?: string;
    goal?: string;
    clickId?: string;
    valueCents?: number;
    campaignId?: string;
  } | null;
  const key = body?.key?.trim() ?? "";
  const goal = body?.goal?.trim() || "conversion";
  if (!key) return Response.json({ error: "Missing conversion key." }, { status: 400 });
  const recorded = await record(request, key, goal, body?.clickId?.trim() || null, Number(body?.valueCents ?? 0) || 0, body?.campaignId?.trim() || null);
  if (!recorded) return Response.json({ error: "Unknown conversion key." }, { status: 404 });
  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");
  if (!trackingAllowed(request)) {
    return new Response(gif, { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
  }
  if (!(await allowHit(`pixel:${clientIp(request)}`, 60, "1 minute"))) {
    return new Response("Too many requests", { status: 429 });
  }
  const url = new URL(request.url);
  const key = url.searchParams.get("key")?.trim() ?? "";
  const goal = url.searchParams.get("goal")?.trim() || "conversion";
  const clickId = url.searchParams.get("click")?.trim() || null;
  const value = Number(url.searchParams.get("value") ?? "0") || 0;
  if (key) await record(request, key, goal, clickId, value, url.searchParams.get("campaign")?.trim() || null);
  return new Response(gif, {
    headers: {
      "content-type": "image/gif",
      "cache-control": "no-store",
    },
  });
}
