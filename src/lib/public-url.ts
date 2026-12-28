export function appPublicUrl(): string {
  return (process.env.APP_PUBLIC_URL ?? "").trim().replace(/\/$/, "");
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
