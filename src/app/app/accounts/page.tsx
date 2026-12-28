import { Card } from "@/components/ui";
import { AccountActions } from "@/components/account-actions";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { credentialsPresent, effectiveMode, PLATFORMS, PLATFORM_META, requestedMode } from "@/lib/platforms";

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const ctx = await requireBusiness();
  const { notice } = await searchParams;
  const accounts = await sql<{ platform: string; handle: string; followers: number; mode: string }>(
    "select platform, handle, followers, mode from social_accounts where business_id = $1",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Accounts</h1>
        <p className="mt-1 text-[var(--muted)]">Each platform is an adapter. Mock mode stays on until credentials exist and the platform mode is set to live.</p>
        {notice ? <p className="mt-3 text-sm text-[var(--clay)]">{notice}</p> : null}
      </div>
      <div className="grid gap-4">
        {PLATFORMS.map((platform) => {
          const account = accounts.find((row) => row.platform === platform);
          const meta = PLATFORM_META[platform];
          const live = requestedMode(platform) === "live";
          const configured = credentialsPresent(platform);
          return (
            <Card key={platform}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="serif text-2xl">{meta.name}</h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {account ? `@${account.handle} · ${account.followers.toLocaleString()} followers` : "Not connected"}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Requested {requestedMode(platform)} · running {effectiveMode(platform)} · credentials {configured ? "present" : "missing"}
                  </p>
                  {live && !configured ? (
                    <p className="mt-2 text-sm text-[var(--clay)]">{meta.name} is not configured. Add its developer app keys before connecting a live account.</p>
                  ) : null}
                  <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{meta.review}</p>
                </div>
                {ctx.demo ? null : <AccountActions platform={platform} connected={Boolean(account)} live={live} configured={configured} />}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
