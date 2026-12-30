export type ConversionInput = {
  key: string;
  goal: string;
  clickId: string | null;
  valueCents: number;
  campaignId: string | null;
  orderId: string | null;
  consent: boolean;
};

const MAX_VALUE = 10_000_000;

function text(value: unknown, max: number): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, max) : "";
}

export function cents(value: unknown): number {
  const amount = Math.round(Number(value));
  return Number.isFinite(amount) ? Math.max(0, Math.min(amount, MAX_VALUE)) : 0;
}

/** Everything here comes from other people's websites, so nothing about its shape is trusted. */
export function readConversion(body: unknown): ConversionInput {
  const raw = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  return {
    key: text(raw.key, 100),
    goal: text(raw.goal, 80) || "conversion",
    clickId: text(raw.clickId, 80) || null,
    valueCents: cents(raw.valueCents),
    campaignId: text(raw.campaignId, 80) || null,
    orderId: text(raw.orderId, 120) || null,
    consent: raw.consent === true,
  };
}
