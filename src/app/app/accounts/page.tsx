import { Card } from "@/components/ui";
import { AccountActions } from "@/components/account-actions";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { credentialsPresent, effectiveMode, PLATFORMS, PLATFORM_META, requestedMode } from "@/lib/platforms";

export default async function AccountsPage() {
  const ctx = await requireBusiness();
  const accounts = await sql<{ platform: string; handle: string; followers: number; mode: string }>(
    "select platform, handle, followers, mode from social_accounts where business_id = $1",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Accounts</h1>
        <p className="mt-1 text-[var(--muted)]">Each platform is an adapter. Mock mode stays on until credentials exist and the platform mode is set to live.</p>
      </div>
      <div className="grid gap-4">
        {PLATFORMS.map((platform) => {
          const account = accounts.find((row) => row.platform === platform);
          const meta = PLATFORM_META[platform];
          return (
            <Card key={platform}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="serif text-2xl">{meta.name}</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {account ? `@${account.handle} · ${account.followers.toLocaleString()} followers` : "Not connected"}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Requested {requestedMode(platform)} · running {effectiveMode(platform)} · credentials {credentialsPresent(platform) ? "present" : "missing"}
                  </p>
                  <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{meta.review}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Flip live with {meta.credentials.join(", ")}</p>
                </div>
                {ctx.demo ? null : <AccountActions platform={platform} connected={Boolean(account)} />}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
