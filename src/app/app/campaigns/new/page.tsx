import { CampaignComposer } from "@/components/campaign-composer";
import { requireBusiness } from "@/lib/auth";
import { sql, sqlOne } from "@/lib/db";

export default async function NewCampaignPage() {
  const ctx = await requireBusiness();
  const lists = await sql<{ id: string; name: string }>("select id, name from email_lists where business_id = $1 order by name", [ctx.business.id]);
  const tags = await sql<{ id: string; name: string }>("select id, name from email_tags where business_id = $1 order by name", [ctx.business.id]);
  const business = await sqlOne<{ brand_color: string; physical_address: string | null; email_from_name: string | null }>(
    "select brand_color, physical_address, email_from_name from businesses where id = $1",
    [ctx.business.id],
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">New campaign</h1>
        <p className="mt-1 text-[var(--muted)]">Preview the email, send a test, then send now or schedule it.</p>
      </div>
      <CampaignComposer
        lists={lists}
        tags={tags}
        businessName={ctx.business.name}
        brandColor={business?.brand_color || "#1f6b4a"}
        address={business?.physical_address || ""}
        defaultFrom={business?.email_from_name || ctx.business.name}
        readOnly={ctx.demo}
      />
    </div>
  );
}
