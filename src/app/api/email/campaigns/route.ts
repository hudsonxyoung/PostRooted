import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { emailCap, emailUsage, sanitizeEmailHtml, startCampaign, validEmail } from "@/lib/email";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireVerified } = await import("@/lib/verify");
    const blocked = await requireVerified(ctx);
    if (blocked) return blocked;
    if (ctx.demo) {
      return Response.json({ error: "The demo workspace cannot send campaign email." }, { status: 403 });
    }
    if (ctx.business.plan_status !== "active") {
      return Response.json({ error: "Choose a plan before sending campaigns." }, { status: 402 });
    }
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      name?: string;
      subject?: string;
      preheader?: string;
      fromName?: string;
      replyTo?: string;
      listId?: string;
      tagId?: string;
      html?: string;
      action?: "draft" | "send" | "schedule";
      scheduledAt?: string;
    } | null;
    const name = body?.name?.trim() ?? "";
    const subject = body?.subject?.trim() ?? "";
    const html = sanitizeEmailHtml(body?.html ?? "");
    if (name.length < 2 || subject.length < 2 || html.length < 2) {
      return Response.json({ error: "Add a name, subject, and body." }, { status: 400 });
    }
    const replyTo = body?.replyTo?.trim() || null;
    if (replyTo && !validEmail(replyTo)) return Response.json({ error: "Reply-to must be an email address." }, { status: 400 });

    const campaignId = body?.id && body.id.startsWith("cmp_") ? body.id : id("cmp");
    const existing = body?.id
      ? await sqlOne<{ status: string }>("select status from email_campaigns where id = $1 and business_id = $2", [
          body.id,
          ctx.business.id,
        ])
      : null;
    if (existing && existing.status !== "draft" && existing.status !== "scheduled") {
      return Response.json({ error: "Only a draft or scheduled campaign can be edited." }, { status: 409 });
    }

    const listId = body?.listId || null;
    const tagId = body?.tagId || null;
    if (existing) {
      await sql(
        `update email_campaigns
         set name = $3, subject = $4, preheader = $5, from_name = $6, reply_to = $7, list_id = $8, tag_id = $9, html = $10
         where id = $1 and business_id = $2`,
        [
          campaignId,
          ctx.business.id,
          name.slice(0, 120),
          subject.slice(0, 180),
          body?.preheader?.trim().slice(0, 180) || null,
          (body?.fromName?.trim() || ctx.business.name).slice(0, 80),
          replyTo,
          listId,
          tagId,
          html,
        ],
      );
    } else {
      await sql(
        `insert into email_campaigns
          (id, business_id, name, subject, preheader, from_name, reply_to, list_id, tag_id, html, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'draft')`,
        [
          campaignId,
          ctx.business.id,
          name.slice(0, 120),
          subject.slice(0, 180),
          body?.preheader?.trim().slice(0, 180) || null,
          (body?.fromName?.trim() || ctx.business.name).slice(0, 80),
          replyTo,
          listId,
          tagId,
          html,
        ],
      );
    }

    if (body?.action === "schedule" || body?.action === "send") {
      const address = await sqlOne<{ physical_address: string | null }>(
        "select physical_address from businesses where id = $1",
        [ctx.business.id],
      );
      if (!address?.physical_address?.trim()) {
        return Response.json({ error: "Add a physical mailing address in Settings before sending." }, { status: 400 });
      }
      const used = await emailUsage(ctx.business.id);
      if (used >= emailCap(ctx.business.plan)) {
        return Response.json({ error: "This month's email send cap is used up." }, { status: 402 });
      }
      if (body.action === "schedule") {
        const when = body.scheduledAt ? new Date(body.scheduledAt) : null;
        if (!when || Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) {
          return Response.json({ error: "Choose a future send time." }, { status: 400 });
        }
        await sql("update email_campaigns set status = 'scheduled', scheduled_at = $3 where id = $1 and business_id = $2", [
          campaignId,
          ctx.business.id,
          when.toISOString(),
        ]);
      } else {
        await sql("update email_campaigns set status = 'scheduled', scheduled_at = now() where id = $1 and business_id = $2", [
          campaignId,
          ctx.business.id,
        ]);
        await startCampaign(campaignId, ctx.business.id);
      }
    }

    return Response.json({ id: campaignId });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not save the campaign." }, { status });
  }
}
