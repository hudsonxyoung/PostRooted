import { AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { limitsFor } from "@/lib/plan-guard";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    if (!limitsFor(ctx).approvals) {
      return Response.json({ error: "Approvals are included on Pro. Upgrade on Billing." }, { status: 402 });
    }
    if (ctx.role !== "owner" && ctx.role !== "admin" && !ctx.demo) {
      return Response.json({ error: "Owners and admins can approve posts." }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as { id?: string } | null;
    const post = await sqlOne<{ id: string }>(
      "select id from posts where id = $1 and business_id = $2 and status = 'pending_approval'",
      [body?.id ?? "", ctx.business.id],
    );
    if (!post) return Response.json({ error: "That post is not waiting for approval." }, { status: 404 });
    await sql("update posts set status = 'scheduled' where id = $1 and business_id = $2", [post.id, ctx.business.id]);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not approve the post." }, { status: 500 });
  }
}
