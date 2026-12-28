import { Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { credentialsPresent, PLATFORMS, PLATFORM_META, requestedMode } from "@/lib/platforms";
import { appPublicUrl, callbackUrl, legalUrls } from "@/lib/public-url";

export default async function SettingsPage() {
  const ctx = await requireBusiness();
  if (ctx.role !== "owner" && ctx.role !== "admin") {
    return <p className="text-sm text-[var(--muted)]">Owners and admins can view developer callback URLs.</p>;
  }
  const legal = legalUrls();
  const base = appPublicUrl();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="serif text-4xl">Settings</h1>
        <p className="mt-1 text-[var(--muted)]">Developer console URLs for {ctx.business.name}. The published default origin is https://postrooted.apps.grok.bot.</p>
      </div>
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
        <h2 className="serif text-2xl">Legal and Meta URLs</h2>
        <ul className="mt-3 space-y-2 text-sm">
          <li>Privacy Policy: {legal.privacy}</li>
          <li>Terms of Service: {legal.terms}</li>
          <li>Data deletion: {legal.dataDeletion}</li>
          <li>Meta data deletion callback: {legal.dataDeletionCallback}</li>
        </ul>
      </Card>
    </div>
  );
}
