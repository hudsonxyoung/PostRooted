import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";

async function record(request: Request, key: string, goal: string, clickId: string | null, valueCents: number) {
  await ready();
  const business = await sqlOne<{ id: string }>("select id from businesses where conversion_key = $1", [key]);
  if (!business) return null;
  let linkId: string | null = null;
  let source: string | null = null;
  if (clickId) {
    const click = await sqlOne<{ link_id: string; source: string; business_id: string }>(
      "select link_id, source, business_id from link_clicks where id = $1",
      [clickId],
    );
    if (click && click.business_id === business.id) {
      linkId = click.link_id;
      source = click.source;
    }
  }
  await sql(
    `insert into conversions (id, business_id, link_id, click_id, goal, value_cents, source)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [id("cnv"), business.id, linkId, clickId, goal.slice(0, 80), Math.max(0, Math.min(valueCents, 10_000_000)), source],
  );
  return business.id;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    key?: string;
    goal?: string;
    clickId?: string;
    valueCents?: number;
  } | null;
  const key = body?.key?.trim() ?? "";
  const goal = body?.goal?.trim() || "conversion";
  if (!key) return Response.json({ error: "Missing conversion key." }, { status: 400 });
  const recorded = await record(request, key, goal, body?.clickId?.trim() || null, Number(body?.valueCents ?? 0) || 0);
  if (!recorded) return Response.json({ error: "Unknown conversion key." }, { status: 404 });
  return Response.json({ ok: true });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key")?.trim() ?? "";
  const goal = url.searchParams.get("goal")?.trim() || "conversion";
  const clickId = url.searchParams.get("click")?.trim() || null;
  const value = Number(url.searchParams.get("value") ?? "0") || 0;
  if (key) await record(request, key, goal, clickId, value);
  const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");
  return new Response(gif, {
    headers: {
      "content-type": "image/gif",
      "cache-control": "no-store",
    },
  });
}
