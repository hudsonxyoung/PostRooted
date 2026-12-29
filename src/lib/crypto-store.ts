import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql, sqlOne } from "./db";

function envTokenKey(): Buffer | null {
  const raw = process.env.TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  if (!raw) return null;
  const key = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes.");
  return key;
}

async function legacyKey(name: string): Promise<Buffer> {
  const existing = await sqlOne<{ value: string }>("select value from app_keys where name = $1", [name]);
  if (existing?.value) return Buffer.from(existing.value, "hex");
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_keys (name, value) values ($1, $2) on conflict (name) do nothing", [name, value]);
  const stored = await sqlOne<{ value: string }>("select value from app_keys where name = $1", [name]);
  if (!stored?.value) throw new Error("Could not create an app encryption key.");
  return Buffer.from(stored.value, "hex");
}

async function tokenKey(): Promise<{ key: Buffer; version: "v1" | "v2" }> {
  const env = envTokenKey();
  if (env) return { key: env, version: "v2" };
  if (process.env.NODE_ENV === "production") throw new Error("TOKEN_ENCRYPTION_KEY is not set.");
  return { key: await legacyKey("token_encryption"), version: "v1" };
}

async function appKey(name: string): Promise<Buffer> {
  return legacyKey(name);
}

function seal(plain: string, key: Buffer, version: "v1" | "v2"): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${version}.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

function open(stored: string, key: Buffer): string {
  const [, ivText, tagText, dataText] = stored.split(".");
  if (!ivText || !tagText || !dataText) throw new Error("Stored secret is incomplete.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(dataText, "base64url")), decipher.final()]).toString("utf8");
}

export async function encryptSecret(plain: string): Promise<string> {
  const { key, version } = await tokenKey();
  return seal(plain, key, version);
}

export async function decryptSecret(stored: string | null): Promise<string | null> {
  if (!stored) return null;
  if (!stored.startsWith("v1.") && !stored.startsWith("v2.")) return stored;
  if (stored.startsWith("v2.")) {
    const env = envTokenKey();
    if (!env) throw new Error("TOKEN_ENCRYPTION_KEY is not set.");
    return open(stored, env);
  }
  const legacy = await sqlOne<{ value: string }>("select value from app_keys where name = 'token_encryption'");
  if (!legacy?.value) return null;
  return open(stored, Buffer.from(legacy.value, "hex"));
}

export async function reencryptSecret(stored: string | null): Promise<string | null> {
  if (!stored?.startsWith("v1.") || !envTokenKey()) return stored;
  const plain = await decryptSecret(stored);
  if (!plain) return stored;
  return encryptSecret(plain);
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
