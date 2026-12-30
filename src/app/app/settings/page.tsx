import { isSiteOwner } from "@/lib/site-owner";
import { plain } from "@/lib/plain";
import { siteUrl } from "@/lib/seo";
import { SettingsSwitches } from "@/components/settings-switches";
import { Card } from "@/components/ui";
import { EmailSettingsForm } from "@/components/email-settings-form";
import { requireBusiness } from "@/lib/auth";
import { sqlOne } from "@/lib/db";
import { emailMode } from "@/lib/email-provider";
import { credentialsPresent, PLATFORMS, PLATFORM_META, requestedMode } from "@/lib/platforms";
import { cloudCallback } from "@/lib/cloud-import";
import { cloudOauthReady } from "@/lib/cloud-oauth";
import { appPublicUrl, callbackUrl, legalUrls } from "@/lib/public-url";
import { workspaceUsage } from "@/lib/plan-usage";
import { UsageMeter } from "@/components/plan-lock";
import { planLimits } from "@/lib/platforms";

export default async function SettingsPage() {
  const ctx = await requireBusiness();
  const siteOwner = !ctx.demo && (await isSiteOwner());
  const canManage = ctx.role === "owner" || ctx.role === "admin" || ctx.demo;
  if (!canManage) {
    return <p className="text-sm text-[var(--muted)]">Owners and admins can view developer callback URLs.</p>;
  }
  const legal = legalUrls();
  const base = appPublicUrl();
  const business = await sqlOne<{ physical_address: string | null; email_from_name: string | null }>(
    "select physical_address, email_from_name from businesses where id = $1",
    [ctx.business.id],
  );
  const domain = await sqlOne<{ domain: string; status: string; records_json: string }>(
    "select domain, status, records_json from email_domains where business_id = $1",
    [ctx.business.id],
  );
  const records = domain ? (JSON.parse(domain.records_json) as { type: string; name: string; value: string; record: string }[]) : [];
  const usage = await workspaceUsage(ctx.business.id, ctx.business.plan, ctx.demo);
  const plan = planLimits(ctx.business.plan, ctx.demo);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Settings</h1>
        <p className="mt-1 text-[var(--muted)]">Display, plan usage, and email for {ctx.business.name}.</p>
      </div>
      <Card>
        <h2 className="serif text-2xl">Display</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">These switches stay on this browser.</p>
        <SettingsSwitches />
      </Card>
      <Card>
        <h2 className="serif text-2xl">Plan usage</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">{ctx.demo ? "Demo workspace on Pro" : `${plan.label} · ${plan.support} support`}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {usage.meters.map((meter) => (
            <UsageMeter key={meter.label} label={meter.label} used={meter.used} cap={meter.cap} />
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="serif text-2xl">Email sender</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {emailMode() === "mock"
            ? "No Resend key is set, so campaign sends are logged in mock mode."
            : "Campaigns send through Resend."}{" "}
          Until a domain is verified, mail uses the shared PostRooted sender.{siteOwner ? ` Webhook URL: ${base || siteUrl()}/api/email/webhook` : ""}
        </p>
        <div className="mt-4">
          <EmailSettingsForm
            address={business?.physical_address || ""}
            fromName={business?.email_from_name || ctx.business.name}
            domain={domain?.domain || ""}
            readOnly={false}
          />
        </div>
        {domain ? <p className="mt-3 text-sm">Domain {domain.domain}: {plain(domain.status)}.</p> : null}
        {records.length > 0 ? (
          <ul className="mt-3 space-y-2 text-sm">
            {records.map((record) => (
              <li key={`${record.type}-${record.name}-${record.value}`}>
                {record.record} · {record.type} · {record.name} · {record.value}
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
      {!siteOwner ? null : (
        <>
          <Card>
            <h2 className="serif text-2xl">Public URL</h2>
            <p className="mt-2 text-sm">{base || "APP_PUBLIC_URL is not set."}</p>
          </Card>
          <Card>
            <h2 className="serif text-2xl">OAuth callback URLs</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {PLATFORMS.map((platform) => (
                <li key={platform}>
                  {PLATFORM_META[platform].name}: {callbackUrl(platform) || `/api/oauth/${platform}/callback`} · {requestedMode(platform)} · {credentialsPresent(platform) ? "keys present" : "not configured"}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="serif text-2xl">Cloud library callbacks</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>Google Photos: {cloudCallback("google-photos")} · {cloudOauthReady("google-photos").ok ? "keys present" : "not configured"}</li>
              <li>Google Drive: {cloudCallback("google-drive")} · {cloudOauthReady("google-drive").ok ? "keys present" : "not configured"}</li>
              <li>Dropbox: {cloudCallback("dropbox")} · {cloudOauthReady("dropbox").ok ? "keys present" : "not configured"}</li>
            </ul>
          </Card>
          <Card>
            <h2 className="serif text-2xl">Legal and Meta URLs</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>Privacy Policy: {legal.privacy}</li>
              <li>Terms of Service: {legal.terms}</li>
              <li>Data deletion: {legal.dataDeletion}</li>
              <li>Meta data deletion callback: {legal.dataDeletionCallback}</li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
