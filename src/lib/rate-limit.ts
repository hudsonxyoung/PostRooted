import { sql, sqlOne } from "./db";
import { id } from "./ids";

export function clientIp(request: Request): string {
  if (process.env.TRUST_PROXY_HEADERS === "1") {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwarded) return forwarded.slice(0, 80);
    const real = request.headers.get("x-real-ip")?.trim();
    if (real) return real.slice(0, 80);
  }
  return "direct";
}

export async function allowHit(key: string, limit: number, windowSql: string): Promise<boolean> {
  const row = await sqlOne<{ n: number }>(
    `select count(*)::int as n from help_hits where client_key = $1 and created_at >= now() - interval '${windowSql}'`,
    [key],
  );
  if ((row?.n ?? 0) >= limit) return false;
  await sql("insert into help_hits (id, client_key) values ($1, $2)", [id("hit"), key]);
  return true;
}

export function publicHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
    if (host === "metadata.google.internal" || host === "169.254.169.254") return null;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return null;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return null;
    if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) return null;
    return url.toString();
  } catch {
    return null;
  }
}
