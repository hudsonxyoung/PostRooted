import { assertWritable, AuthError, requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";
import { createProviderDomain, refreshProviderDomain } from "@/lib/email-provider";
import { limitsFor } from "@/lib/plan-guard";

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    if (ctx.role !== "owner" && ctx.role !== "admin") {
      return Response.json({ error: "Owners and admins can set the sending domain." }, { status: 403 });
    }
    if (!limitsFor(ctx).senderDomain) {
      return Response.json({ error: "Sender domain verification is included on Growth and Pro. Upgrade on Billing." }, { status: 402 });
    }
    const body = (await request.json().catch(() => null)) as { domain?: string; action?: "save" | "refresh"; address?: string; fromName?: string } | null;
    if (body?.address !== undefined || body?.fromName !== undefined) {
      await sql("update businesses set physical_address = coalesce($2, physical_address), email_from_name = coalesce($3, email_from_name) where id = $1", [
        ctx.business.id,
        body.address?.trim().slice(0, 200) || null,
        body.fromName?.trim().slice(0, 80) || null,
      ]);
    }
    if (body?.action === "refresh") {
      const current = await sqlOne<{ provider_id: string | null; records_json: string }>(
        "select provider_id, records_json from email_domains where business_id = $1",
        [ctx.business.id],
      );
      if (!current?.provider_id) return Response.json({ error: "Add a domain first." }, { status: 400 });
      const refreshed = await refreshProviderDomain(current.provider_id);
      const status = refreshed.status === "verified" ? "verified" : "pending";
      await sql("update email_domains set status = $2, records_json = $3, updated_at = now() where business_id = $1", [
        ctx.business.id,
        status,
        JSON.stringify(refreshed.records.length ? refreshed.records : JSON.parse(current.records_json)),
      ]);
      return Response.json({ status });
    }
    const domain = body?.domain?.trim().toLowerCase() ?? "";
    if (!domain) return Response.json({ ok: true });
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return Response.json({ error: "Enter a domain such as mail.example.com." }, { status: 400 });
    const created = await createProviderDomain(domain);
    await sql(
      `insert into email_domains (business_id, domain, status, provider_id, records_json, updated_at)
       values ($1, $2, $3, $4, $5, now())
       on conflict (business_id) do update
         set domain = excluded.domain, status = excluded.status, provider_id = excluded.provider_id,
             records_json = excluded.records_json, updated_at = now()`,
      [ctx.business.id, domain, created.status === "verified" ? "verified" : "pending", created.id, JSON.stringify(created.records)],
    );
    return Response.json({ ok: true, records: created.records });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 500;
    return Response.json({ error: error instanceof Error ? error.message : "Could not save the domain." }, { status });
  }
}
