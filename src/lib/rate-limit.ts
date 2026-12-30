import { sql, sqlOne } from "./db";
import { id } from "./ids";

export { clientIp } from "./client-ip";

export async function allowHit(key: string, limit: number, windowSql: string): Promise<boolean> {
  const row = await sqlOne<{ n: number }>(
    `select count(*)::int as n from help_hits where client_key = $1 and created_at >= now() - interval '${windowSql}'`,
    [key],
  );
  if ((row?.n ?? 0) >= limit) return false;
  await sql("insert into help_hits (id, client_key) values ($1, $2)", [id("hit"), key]);
  return true;
}

/** Limits look back an hour at most, so older entries, which can hold visitor addresses, are not kept. */
export async function forgetOldHits(): Promise<void> {
  await sql("delete from help_hits where created_at < now() - interval '1 day'");
}
