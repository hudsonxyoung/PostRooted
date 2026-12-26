import { randomBytes, randomUUID } from "node:crypto";

export function id(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function token(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function shortCode(): string {
  return randomBytes(4).toString("base64url").replace(/[^a-zA-Z0-9]/g, "x").slice(0, 7);
}
