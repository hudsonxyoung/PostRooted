import { createHmac, timingSafeEqual } from "node:crypto";

export type DnsRecord = {
  record: string;
  name: string;
  type: string;
  value: string;
  priority?: number;
  status?: string;
};

export type OutboundEmail = {
  from: string;
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  headers: Record<string, string>;
  tags: { name: string; value: string }[];
};

export function emailMode(): "mock" | "live" {
  return process.env.RESEND_API_KEY?.trim() ? "live" : "mock";
}

export function sharedFromAddress(): string {
  return process.env.EMAIL_SHARED_FROM?.trim() || "PostRooted <campaigns@mail.postrooted.example>";
}

async function resend(path: string, init?: RequestInit): Promise<Response> {
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  return fetch(`https://api.resend.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

export async function sendProviderEmail(message: OutboundEmail, forceMock = false): Promise<{ id: string }> {
  if (forceMock || emailMode() === "mock") {
    const id = `mock_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    console.info("email mock send", { id, to: message.to, subject: message.subject });
    return { id };
  }
  const response = await resend("/emails", {
    method: "POST",
    body: JSON.stringify({
      from: message.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      reply_to: message.replyTo || undefined,
      headers: message.headers,
      tags: message.tags,
    }),
  });
  const data = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!response.ok || !data?.id) {
    throw new Error(data?.message || "The email provider rejected the send.");
  }
  return { id: data.id };
}

export async function createProviderDomain(domain: string): Promise<{ id: string; status: string; records: DnsRecord[] }> {
  if (emailMode() === "mock") {
    return {
      id: `mock_domain_${domain}`,
      status: "pending",
      records: [
        { record: "DKIM", name: "resend._domainkey", type: "TXT", value: "p=mock-dkim-key", status: "not_started" },
        { record: "SPF", name: "send", type: "MX", value: "feedback-smtp.us-east-1.amazonses.com", priority: 10, status: "not_started" },
        { record: "SPF", name: "send", type: "TXT", value: "v=spf1 include:amazonses.com ~all", status: "not_started" },
        { record: "Tracking", name: "links", type: "CNAME", value: "links1.resend-dns.com", status: "not_started" },
      ],
    };
  }
  const response = await resend("/domains", { method: "POST", body: JSON.stringify({ name: domain }) });
  const data = (await response.json().catch(() => null)) as {
    id?: string;
    status?: string;
    records?: DnsRecord[];
    message?: string;
  } | null;
  if (!response.ok || !data?.id) throw new Error(data?.message || "Could not start domain verification.");
  return { id: data.id, status: data.status || "pending", records: data.records ?? [] };
}

export async function refreshProviderDomain(providerId: string): Promise<{ status: string; records: DnsRecord[] }> {
  if (emailMode() === "mock" || providerId.startsWith("mock_")) {
    return { status: "pending", records: [] };
  }
  await resend(`/domains/${providerId}/verify`, { method: "POST" });
  const response = await resend(`/domains/${providerId}`);
  const data = (await response.json().catch(() => null)) as { status?: string; records?: DnsRecord[]; message?: string } | null;
  if (!response.ok) throw new Error(data?.message || "Could not refresh domain status.");
  return { status: data?.status || "pending", records: data?.records ?? [] };
}

export function verifyResendWebhook(payload: string, headers: Headers): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET?.trim() ?? "";
  if (!secret) return false;
  const id = headers.get("svix-id") ?? "";
  const timestamp = headers.get("svix-timestamp") ?? "";
  const signature = headers.get("svix-signature") ?? "";
  if (!id || !timestamp || !signature) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const raw = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(raw, "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${payload}`).digest("base64");
  return signature.split(" ").some((part) => {
    const value = part.includes(",") ? part.split(",")[1] : part;
    const left = Buffer.from(value);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  });
}
