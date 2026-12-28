"use client";

import { FormEvent, useState } from "react";

type Message = { role: "user" | "assistant"; text: string };

export function HelpChat() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "I'm Ashlyn, PostRooted's assistant. Ask about features, platforms, pricing, the demo, or how PostRooted would help a shop like yours." },
  ]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;
    setDraft("");
    setMessages((current) => [...current, { role: "user", text: question }]);
    setPending(true);
    const response = await fetch("/api/help", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await response.json().catch(() => null);
    setPending(false);
    setMessages((current) => [
      ...current,
      { role: "assistant", text: data?.answer ?? data?.error ?? "I couldn't answer that just now. Try /signup or /privacy." },
    ]);
  }

  return (
    <div className="fixed bottom-4 right-4 z-20">
      {open ? (
        <section className="mb-3 flex h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col rounded-3xl border border-[var(--line)] bg-[var(--card)] shadow-lg" aria-label="Ashlyn, PostRooted assistant">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
            <h2 className="text-sm font-medium">Ashlyn · PostRooted assistant</h2>
            <button type="button" className="text-sm text-[var(--muted)]" onClick={() => setOpen(false)}>Close</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {messages.map((message, index) => (
              <p key={index} className={message.role === "user" ? "text-right" : "text-[var(--muted)]"}>{message.text}</p>
            ))}
          </div>
          <form className="flex gap-2 border-t border-[var(--line)] p-3" onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="help-question">Question</label>
            <input
              id="help-question"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={400}
              placeholder="Ask a question"
              className="min-w-0 flex-1 rounded-full border border-[var(--line)] px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-full bg-[var(--pine)] px-3 py-2 text-sm text-white" disabled={pending}>
              Send
            </button>
          </form>
        </section>
      ) : null}
      <button
        type="button"
        className="rounded-full bg-[var(--pine)] px-4 py-3 text-sm font-medium text-white shadow-lg"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        Ask Ashlyn
      </button>
    </div>
  );
}
