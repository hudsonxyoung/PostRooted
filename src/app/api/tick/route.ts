import { requireBusiness } from "@/lib/auth";
import { publishDuePosts } from "@/lib/publisher";

export async function POST() {
  try {
    await requireBusiness();
  } catch {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  const published = await publishDuePosts();
  return Response.json({ ok: true, published }, { headers: { "cache-control": "no-store" } });
}
