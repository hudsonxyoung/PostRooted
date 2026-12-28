export function appPublicUrl(): string {
  const configured = (process.env.APP_PUBLIC_URL ?? "").trim().replace(/\/$/, "");
  if (configured) return configured;
  if ((process.env.CURSOR_APP_ID ?? "").trim()) return "https://postrooted.apps.grok.bot";
  return "";
}

export function callbackUrl(platform: string): string {
  const base = appPublicUrl();
  if (!base) return "";
  return `${base}/api/oauth/${platform}/callback`;
}

export function legalUrls(): { privacy: string; terms: string; dataDeletion: string; dataDeletionCallback: string } {
  const base = appPublicUrl();
  return {
    privacy: base ? `${base}/privacy` : "/privacy",
    terms: base ? `${base}/terms` : "/terms",
    dataDeletion: base ? `${base}/data-deletion` : "/data-deletion",
    dataDeletionCallback: base ? `${base}/api/meta/data-deletion` : "/api/meta/data-deletion",
  };
}
