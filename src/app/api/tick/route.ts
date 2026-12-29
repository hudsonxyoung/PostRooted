import { requireBusiness } from "@/lib/auth";
import { publishDuePosts } from "@/lib/publisher";
import { allowHit } from "@/lib/rate-limit";

export async function POST() {
  let businessId = "";
  try {
    const ctx = await requireBusiness();
    businessId = ctx.business.id;
  } catch {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!(await allowHit(`tick:${businessId}`, 20, "1 minute"))) {
    return Response.json({ error: "Too many publish checks. Try again in a minute." }, { status: 429 });
  }
  const published = await publishDuePosts(10, businessId);
  return Response.json({ ok: true, published }, { headers: { "cache-control": "no-store" } });
}
