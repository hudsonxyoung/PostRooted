import { Card } from "@/components/ui";
import { ComposeForm } from "@/components/compose-form";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";

export default async function ComposePage() {
  const ctx = await requireBusiness();
  const accounts = await sql<{ platform: string }>(
    "select platform from social_accounts where business_id = $1 and status = 'connected'",
    [ctx.business.id],
  );
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="serif text-4xl">Compose</h1>
      <p className="text-[var(--muted)]">Describe the post, attach media, choose platforms, and pick a time. The publisher sends it when that time arrives.</p>
      <Card>
        <ComposeForm connected={accounts.map((row) => row.platform)} />
      </Card>
    </div>
  );
}
