import { ready, sql, sqlOne } from "@/lib/db";
import { id } from "@/lib/ids";
import { allowHit, clientIp } from "@/lib/rate-limit";
import { safeHttpUrl } from "@/lib/urls";

const COUNTED_PER_MINUTE = 120;

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  await ready();
  const { code } = await context.params;
  const link = await sqlOne<{
    id: string;
    business_id: string;
    destination_url: string;
    post_id: string | null;
    source: string;
  }>("select id, business_id, destination_url, post_id, source from short_links where code = $1", [code]);
  if (!link) return new Response("Link not found", { status: 404 });
  const destination = safeHttpUrl(link.destination_url);
  if (!destination) return new Response("Link destination is invalid", { status: 400 });
  const absolute = destination.startsWith("/") ? new URL(destination, request.url).toString() : destination;

  // A visitor always gets through. Past the limit their extra clicks just stop counting.
  const ip = clientIp(request);
  if (ip !== "direct" && !(await allowHit(`link:${link.id}:${ip}`, COUNTED_PER_MINUTE, "1 minute"))) {
    return new Response(null, { status: 302, headers: { location: destination } });
  }

  const url = new URL(request.url);
  const src = url.searchParams.get("src");
  const source = src === "bio" || src === "post" || src === "direct" ? src : link.source === "bio" ? "bio" : link.post_id ? "post" : "direct";
  const clickId = id("clk");
  await sql(
    `insert into link_clicks (id, link_id, business_id, source, post_id, user_agent, referrer)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      clickId,
      link.id,
      link.business_id,
      source,
      link.post_id,
      request.headers.get("user-agent")?.slice(0, 240) ?? null,
      request.headers.get("referer")?.slice(0, 240) ?? null,
    ],
  );

  const redirect = new URL(absolute);
  redirect.searchParams.set("pr_click", clickId);
  const location = destination.startsWith("/")
    ? `${redirect.pathname}${redirect.search}`
    : redirect.toString();
  return new Response(null, { status: 302, headers: { location } });
}
