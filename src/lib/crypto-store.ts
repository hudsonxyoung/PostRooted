import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql, sqlOne } from "./db";

async function appKey(name: string): Promise<Buffer> {
  const existing = await sqlOne<{ value: string }>("select value from app_keys where name = $1", [name]);
  if (existing?.value) return Buffer.from(existing.value, "hex");
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_keys (name, value) values ($1, $2) on conflict (name) do nothing", [name, value]);
  const stored = await sqlOne<{ value: string }>("select value from app_keys where name = $1", [name]);
  if (!stored?.value) throw new Error("Could not create an app encryption key.");
  return Buffer.from(stored.value, "hex");
}

export async function encryptSecret(plain: string): Promise<string> {
  const key = await appKey("token_encryption");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export async function decryptSecret(stored: string | null): Promise<string | null> {
  if (!stored) return null;
  if (!stored.startsWith("v1.")) return stored;
  const [, ivText, tagText, dataText] = stored.split(".");
  if (!ivText || !tagText || !dataText) return null;
  const key = await appKey("token_encryption");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(dataText, "base64url")), decipher.final()]).toString("utf8");
}

export async function signEmailToken(value: string): Promise<string> {
  const key = await appKey("email_signing");
  return createHmac("sha256", key).update(value).digest("base64url");
}

export async function emailTokenValid(value: string, signature: string): Promise<boolean> {
  const expected = await signEmailToken(value);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function signMedia(mediaId: string, expiresAt: number): Promise<string> {
  const key = await appKey("media_signing");
  return createHmac("sha256", key).update(`${mediaId}.${expiresAt}`).digest("base64url");
}

export async function mediaSignatureValid(mediaId: string, expiresAt: number, signature: string): Promise<boolean> {
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 < Date.now()) return false;
  const expected = await signMedia(mediaId, expiresAt);
  const left = Buffer.from(expected);
  const right = Buffer.from(signature);
  return left.length === right.length && timingSafeEqual(left, right);
}
