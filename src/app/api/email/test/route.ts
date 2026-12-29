import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { addEmailUsage, emailCap, emailToken, emailUsage, publicBase, renderCampaignHtml, sanitizeEmailHtml, senderFor, validEmail } from "@/lib/email";
import { sendProviderEmail } from "@/lib/email-provider";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const { requireVerified } = await import("@/lib/verify");
    const blocked = await requireVerified(ctx);
    if (blocked) return blocked;
    const { requireActivePlan } = await import("@/lib/plan-access");
    const unpaid = requireActivePlan(ctx);
    if (unpaid) return unpaid;
    const body = (await request.json().catch(() => null)) as {
      to?: string;
      subject?: string;
      preheader?: string;
      fromName?: string;
      replyTo?: string;
      html?: string;
    } | null;
    const to = ctx.user.email.trim().toLowerCase();
    if (body?.to && body.to.trim().toLowerCase() !== to) {
      return Response.json({ error: "Test emails can only be sent to your own account address." }, { status: 400 });
    }
    if (!validEmail(to)) return Response.json({ error: "Your account email cannot receive a test." }, { status: 400 });
    const recent = await sqlOne<{ n: number }>(
      "select count(*)::int as n from help_hits where client_key = $1 and created_at >= now() - interval '1 hour'",
      [`test:${ctx.business.id}`],
    );
    if ((recent?.n ?? 0) >= 5) {
      return Response.json({ error: "Test sends are limited to 5 per hour." }, { status: 429 });
    }
    if ((await emailUsage(ctx.business.id)) >= emailCap(ctx.business.plan)) {
      return Response.json({ error: "This month's email send cap is used up." }, { status: 402 });
    }
    const business = await sqlOne<{ name: string; brand_color: string; physical_address: string | null }>(
      "select name, brand_color, physical_address from businesses where id = $1",
      [ctx.business.id],
    );
    if (!business?.physical_address?.trim()) {
      return Response.json({ error: "Add a physical mailing address in Settings before sending a test." }, { status: 400 });
    }
    const token = await emailToken(`test_${id("snd")}`);
    const base = await publicBase();
    const html = await renderCampaignHtml({
      html: sanitizeEmailHtml(body?.html ?? ""),
      preheader: body?.preheader,
      businessName: business.name,
      brandColor: business.brand_color || "#1f6b4a",
      address: business.physical_address,
      firstName: ctx.user.name.split(" ")[0],
      email: to,
      unsubscribeUrl: `${base}/u/${token}`,
    });
    await sql("insert into help_hits (id, client_key) values ($1, $2)", [id("hit"), `test:${ctx.business.id}`]);
    await addEmailUsage(ctx.business.id, 1);
    await sendProviderEmail({
      from: await senderFor(ctx.business.id, (body?.fromName || business.name).replace(/[\r\n<>]/g, "").slice(0, 80)),
      to,
      subject: `[Test] ${body?.subject?.trim() || "Campaign preview"}`,
      html,
      replyTo: body?.replyTo,
      headers: {
        "List-Unsubscribe": `<${base}/api/email/unsubscribe?token=${encodeURIComponent(token)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: [{ name: "kind", value: "test" }],
    }, ctx.demo);
    return Response.json({ ok: true, mode: ctx.demo || !process.env.RESEND_API_KEY?.trim() ? "mock" : "live" });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not send the test." }, { status });
  }
}
