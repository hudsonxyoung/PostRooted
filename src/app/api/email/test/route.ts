import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { emailToken, publicBase, renderCampaignHtml, sanitizeEmailHtml, senderFor, validEmail } from "@/lib/email";
import { sendProviderEmail } from "@/lib/email-provider";
import { id } from "@/lib/ids";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const body = (await request.json().catch(() => null)) as {
      to?: string;
      subject?: string;
      preheader?: string;
      fromName?: string;
      replyTo?: string;
      html?: string;
    } | null;
    const to = (body?.to || ctx.user.email).trim().toLowerCase();
    if (!validEmail(to)) return Response.json({ error: "Enter a test address." }, { status: 400 });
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
    await sendProviderEmail({
      from: await senderFor(ctx.business.id, body?.fromName || business.name),
      to,
      subject: `[Test] ${body?.subject?.trim() || "Campaign preview"}`,
      html,
      replyTo: body?.replyTo,
      headers: {
        "List-Unsubscribe": `<${base}/api/email/unsubscribe?token=${encodeURIComponent(token)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      tags: [{ name: "kind", value: "test" }],
    });
    return Response.json({ ok: true, mode: process.env.RESEND_API_KEY?.trim() ? "live" : "mock" });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not send the test." }, { status });
  }
}
