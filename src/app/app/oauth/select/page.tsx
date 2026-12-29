import { Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto-store";
import { sql, sqlOne } from "@/lib/db";
import type { OAuthChoice } from "@/lib/oauth";
import { OAuthSelectForm } from "./select-form";

export default async function OAuthSelectPage({ searchParams }: { searchParams: Promise<{ pending?: string }> }) {
  const ctx = await requireBusiness();
  await sql("delete from oauth_pending where expires_at < now()");
  const { pending } = await searchParams;
  const row = pending
    ? await sqlOne<{ platform: string; payload: string; user_id: string }>(
        "select platform, payload, user_id from oauth_pending where id = $1 and business_id = $2",
        [pending, ctx.business.id],
      )
    : null;
  const payload = row && row.user_id === ctx.user.id ? await decryptSecret(row.payload) : null;
  const choices = payload ? (JSON.parse(payload) as OAuthChoice[]) : [];
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="serif text-4xl">Choose an account</h1>
      <Card>
        {choices.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">That connection expired. Start again from Accounts.</p>
        ) : (
          <OAuthSelectForm pending={pending ?? ""} choices={choices.map((choice) => ({ externalId: choice.externalId, name: choice.name, handle: choice.handle }))} />
        )}
      </Card>
    </div>
  );
}
