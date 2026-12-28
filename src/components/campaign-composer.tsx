"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { escapeHtml, safeBrandColor, sanitizeEmailHtml } from "@/lib/email-html";

const TEMPLATES = {
  newsletter: "<h1>This week at {{business_name}}</h1><p>Hi {{first_name}}, here is what is new.</p><p><a href=\"https://example.com\">See the details</a></p>",
  offer: "<h1>A note for {{first_name}}</h1><p>{{business_name}} has something ready for you.</p><p><a href=\"https://example.com\">Claim the offer</a></p>",
  event: "<h1>You are invited</h1><p>Hi {{first_name}}, save a seat with {{business_name}}.</p><p><a href=\"https://example.com\">Reserve a spot</a></p>",
};

export function CampaignComposer({
  lists,
  tags,
  businessName,
  brandColor,
  address,
  defaultFrom,
  readOnly,
}: {
  lists: { id: string; name: string }[];
  tags: { id: string; name: string }[];
  businessName: string;
  brandColor: string;
  address: string;
  defaultFrom: string;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("Untitled campaign");
  const [subject, setSubject] = useState("A note from {{business_name}}");
  const [preheader, setPreheader] = useState("");
  const [fromName, setFromName] = useState(defaultFrom);
  const [replyTo, setReplyTo] = useState("");
  const [listId, setListId] = useState(lists[0]?.id ?? "");
  const [tagId, setTagId] = useState("");
  const [html, setHtml] = useState(TEMPLATES.newsletter);
  const [mobile, setMobile] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [message, setMessage] = useState("");

  const preview = useMemo(() => {
    const safeName = escapeHtml(businessName);
    const body = sanitizeEmailHtml(html)
      .replaceAll("{{first_name}}", "Ada")
      .replaceAll("{{last_name}}", "Cole")
      .replaceAll("{{email}}", "ada@example.com")
      .replaceAll("{{business_name}}", safeName);
    return `<!doctype html><html><body style="margin:0;background:#f6f1e8;font-family:Georgia,serif">
      <div style="display:none">${escapeHtml(preheader)}</div>
      <div style="max-width:560px;margin:16px auto;background:#fffaf4;border:1px solid #e7dfd2">
        <div style="padding:16px 20px;background:${safeBrandColor(brandColor)};color:#fffaf4">${safeName}</div>
        <div style="padding:20px">${body}</div>
        <div style="padding:16px 20px;font-size:12px;color:#6b6258">${safeName}<br/>${escapeHtml(address || "Physical address required")}<br/>Unsubscribe</div>
      </div></body></html>`;
  }, [html, preheader, businessName, brandColor, address]);

  async function save(action: "draft" | "send" | "schedule") {
    const response = await fetch("/api/email/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, subject, preheader, fromName, replyTo, listId, tagId, html, action, scheduledAt }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      setMessage(data?.error || "Could not save the campaign.");
      return;
    }
    router.push(`/app/campaigns/${data.id}`);
    router.refresh();
  }

  async function sendTest() {
    const response = await fetch("/api/email/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject, preheader, fromName, replyTo, html }),
    });
    const data = await response.json().catch(() => null);
    setMessage(response.ok ? `Test ${data.mode === "mock" ? "logged in mock mode" : "sent"}.` : data?.error || "Could not send the test.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <input value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <input value={preheader} onChange={(event) => setPreheader(event.target.value)} placeholder="Preheader" className="w-full rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={fromName} onChange={(event) => setFromName(event.target.value)} placeholder="From name" className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
          <input value={replyTo} onChange={(event) => setReplyTo(event.target.value)} placeholder="Reply-to" className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <select value={listId} onChange={(event) => setListId(event.target.value)} className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
            <option value="">All subscribed contacts</option>
            {lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
          </select>
          <select value={tagId} onChange={(event) => setTagId(event.target.value)} className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
            <option value="">Any tag</option>
            {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(TEMPLATES).map((key) => (
            <button key={key} type="button" className="rounded-full border border-[var(--line)] px-3 py-1 text-sm" onClick={() => setHtml(TEMPLATES[key as keyof typeof TEMPLATES])}>
              {key}
            </button>
          ))}
        </div>
        <textarea value={html} onChange={(event) => setHtml(event.target.value)} rows={12} className="w-full rounded-xl border border-[var(--line)] px-3 py-2 font-mono text-sm" />
        <p className="text-xs text-[var(--muted)]">Merge fields: {"{{first_name}}"}, {"{{last_name}}"}, {"{{email}}"}, {"{{business_name}}"}.</p>
        {readOnly ? <p className="text-sm text-[var(--muted)]">The demo can preview a campaign, but it cannot send one.</p> : (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void save("draft")} className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">Save draft</button>
            <button type="button" onClick={() => void sendTest()} className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">Send test</button>
            <button type="button" onClick={() => void save("send")} className="rounded-full bg-[var(--pine)] px-4 py-2 text-sm text-white">Send now</button>
            <input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" />
            <button type="button" onClick={() => void save("schedule")} className="rounded-full border border-[var(--line)] px-4 py-2 text-sm">Schedule</button>
          </div>
        )}
        {message ? <p className="text-sm text-[var(--muted)]">{message}</p> : null}
      </div>
      <div>
        <div className="mb-3 flex gap-2">
          <button type="button" onClick={() => setMobile(false)} className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Desktop</button>
          <button type="button" onClick={() => setMobile(true)} className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">Mobile</button>
        </div>
        <iframe title="Campaign preview" sandbox="" srcDoc={preview} className={`h-[32rem] rounded-3xl border border-[var(--line)] bg-white ${mobile ? "w-[360px] max-w-full" : "w-full"}`} />
      </div>
    </div>
  );
}
