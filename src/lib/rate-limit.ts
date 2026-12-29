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
