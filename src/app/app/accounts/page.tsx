import { isSiteOwner } from "@/lib/site-owner";
import { Card } from "@/components/ui";
import { AccountActions } from "@/components/account-actions";
import { requireBusiness } from "@/lib/auth";
import { sql } from "@/lib/db";
import { limitsFor } from "@/lib/plan-guard";
import { credentialsPresent, effectiveMode, PLATFORMS, PLATFORM_META, requestedMode } from "@/lib/platforms";

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const ctx = await requireBusiness();
  const siteOwner = !ctx.demo && (await isSiteOwner());
  const { notice } = await searchParams;
  const limits = limitsFor(ctx);
  const accounts = await sql<{ id: string; platform: string; handle: string; followers: number; mode: string }>(
    "select id, platform, handle, followers, mode from social_accounts where business_id = $1 order by platform, handle",
    [ctx.business.id],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Accounts</h1>
        <p className="mt-1 text-[var(--muted)]">
          {limits.label} includes {limits.accounts} accounts
          {limits.accountsPerPlatform > 1 ? `, up to ${limits.accountsPerPlatform} per platform` : ", one per platform"}.
        </p>
        {notice ? <p className="mt-3 text-sm text-[var(--clay)]">{notice}</p> : null}
      </div>
      <div className="grid gap-4">
        {PLATFORMS.map((platform) => {
          const connected = accounts.filter((row) => row.platform === platform);
          const meta = PLATFORM_META[platform];
          const live = requestedMode(platform) === "live";
          const configured = credentialsPresent(platform);
          const canAdd = connected.length < limits.accountsPerPlatform && accounts.length < limits.accounts;
          return (
            <Card key={platform}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="serif text-2xl">{meta.name}</h2>
                  {connected.length === 0 ? <p className="mt-1 text-sm text-[var(--muted)]">Not connected</p> : null}
                  {connected.map((account) => (
                    <p key={account.id} className="mt-1 text-sm text-[var(--muted)]">
                      @{account.handle} · {account.followers.toLocaleString()} followers
                    </p>
                  ))}
                  {siteOwner ? <p className="mt-2 text-xs text-[var(--muted)]">
                    Requested {requestedMode(platform)} · running {effectiveMode(platform)} · credentials {configured ? "present" : "missing"}
                  </p> : null}
                  {live && !configured ? (
                    <p className="mt-2 text-sm text-[var(--clay)]">{meta.name} is not configured. Add its developer app keys before connecting a live account.</p>
                  ) : null}
                  <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{siteOwner ? meta.review : effectiveMode(platform) === "live" ? "Posts go to your real account." : `This uses sample data until ${meta.name} approves PostRooted.`}</p>
                </div>
                {ctx.demo ? null : (
                  <AccountActions
                    platform={platform}
                    connected={connected.length > 0}
                    canAdd={canAdd}
                    live={live}
                    configured={configured}
                    accountId={connected[0]?.id}
                  />
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
