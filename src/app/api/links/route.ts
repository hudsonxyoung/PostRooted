import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { id, shortCode } from "@/lib/ids";
import { limitsFor } from "@/lib/plan-guard";
import { safeHttpUrl } from "@/lib/urls";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    const { requireVerified } = await import("@/lib/verify");
    const unverified = await requireVerified(ctx);
    if (unverified) return unverified;
    const body = (await request.json().catch(() => null)) as {
      label?: string;
      destination?: string;
      addToBio?: boolean;
    } | null;
    const label = body?.label?.trim() ?? "";
    const destination = body?.destination ? safeHttpUrl(body.destination.trim()) : null;
    if (label.length < 2 || !destination) {
      return Response.json({ error: "Add a label and an http(s) destination." }, { status: 400 });
    }
    const limits = limitsFor(ctx);
    if (body?.addToBio && !limits.bio) {
      return Response.json({ error: "The bio page is included on Growth and Pro. Upgrade on Billing." }, { status: 402 });
    }
    if (limits.links != null) {
      const count = await sqlOne<{ n: number }>("select count(*)::int as n from short_links where business_id = $1", [ctx.business.id]);
      if ((count?.n ?? 0) >= limits.links) {
        return Response.json({ error: `The ${limits.label} plan includes ${limits.links} tracked links. Upgrade on Billing for more.` }, { status: 402 });
      }
    }
    let code = shortCode();
    for (let i = 0; i < 6; i += 1) {
      const clash = await sqlOne("select id from short_links where code = $1", [code]);
      if (!clash) break;
      code = shortCode();
    }
    const linkId = id("lnk");
    await sql(
      `insert into short_links (id, business_id, code, destination_url, label, source)
       values ($1,$2,$3,$4,$5,$6)`,
      [linkId, ctx.business.id, code, destination, label, body?.addToBio ? "bio" : "manual"],
    );
    if (body?.addToBio) {
      const max = await sqlOne<{ n: number }>(
        "select coalesce(max(sort_order),0)::int as n from bio_links where business_id = $1",
        [ctx.business.id],
      );
      await sql(
        "insert into bio_links (id, business_id, link_id, label, sort_order) values ($1,$2,$3,$4,$5)",
        [id("bio"), ctx.business.id, linkId, label, (max?.n ?? 0) + 1],
      );
    }
    return Response.json({ ok: true, code });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not create the link." }, { status: 500 });
  }
}
