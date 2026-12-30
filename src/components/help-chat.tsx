"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = { role: "user" | "assistant"; text: string };

const TEASER_KEY = "postrooted_ashlyn_teaser";
const TEASERS = [
  "Hi, I'm Ashlyn, your AI assistant! What's the hardest part of keeping your business's social media on track?",
  "Hi, I'm Ashlyn, your AI assistant! Want to see how a shop can schedule posts and tell which links became customers?",
  "Hi, I'm Ashlyn, your AI assistant! Curious how PostRooted would fit a bakery, restaurant, or salon?",
];

export function HelpChat() {
  const [open, setOpen] = useState(false);
  const [replyKey, setReplyKey] = useState("");
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState("");
  const [teaser, setTeaser] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi, I'm Ashlyn, your AI assistant! Ask about features, platforms, pricing, the demo, or how PostRooted would help a shop like yours." },
  ]);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem(TEASER_KEY) || window.innerWidth < 640) return;
    const timer = window.setTimeout(() => {
      if (sessionStorage.getItem(TEASER_KEY) || window.innerWidth < 640) return;
      setTeaser(TEASERS[Math.floor(Math.random() * TEASERS.length)] ?? TEASERS[0]);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  function rememberTeaser() {
    sessionStorage.setItem(TEASER_KEY, "1");
    setTeaser(null);
  }

  function openChat(fromTeaser = false) {
    if (fromTeaser && teaser) {
      setMessages([{ role: "assistant", text: teaser }]);
    }
    rememberTeaser();
    setOpen(true);
  }

  function closeChat() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeChat();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("button, input, a")].filter((item) => !item.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;
    setDraft("");
    await send({ question }, question);
  }

  async function onReplyEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email || pending) return;
    await send({ replyKey, email }, email);
  }

  async function send(body: Record<string, string>, text: string) {
    setMessages((current) => [...current, { role: "user", text }]);
    setPending(true);
    const response = await fetch("/api/help", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    setPending(false);
    if (response?.ok) setReplyKey(data?.replyKey ?? "");
    setMessages((current) => [
      ...current,
      { role: "assistant", text: data?.answer ?? data?.error ?? "I couldn't answer that just now. Please try again in a moment." },
    ]);
  }

  return (
    <div className="fixed bottom-4 right-4 z-20 flex max-w-[calc(100vw-2rem)] flex-col items-end">
      {open ? (
        <section ref={panelRef} role="dialog" aria-modal="true" className="mb-3 flex h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col rounded-3xl border border-[var(--line)] bg-[var(--card)] shadow-lg" aria-label="Ashlyn, PostRooted assistant">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
            <h2 className="text-sm font-medium">Ashlyn · PostRooted assistant</h2>
            <button type="button" className="min-h-6 min-w-6 text-sm text-[var(--muted)]" onClick={closeChat}>Close</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm" aria-live="polite">
            {messages.map((message, index) => (
              <p key={index} className={message.role === "user" ? "text-right" : "text-[var(--muted)]"}>{message.text}</p>
            ))}
          </div>
          {replyKey ? (
            <form className="flex gap-2 border-t border-[var(--line)] bg-[var(--paper)] p-3" onSubmit={onReplyEmail}>
              <label className="sr-only" htmlFor="reply-email">Your email, so the owner can reply</label>
              <input id="reply-email" name="email" type="email" required autoComplete="email" placeholder="Your email for a reply" className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm" />
              <button type="submit" className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm" disabled={pending}>Leave email</button>
            </form>
          ) : null}
          <form className="flex gap-2 border-t border-[var(--line)] p-3" onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="help-question">Question</label>
            <input
              ref={inputRef}
              id="help-question"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={400}
              placeholder="Ask a question"
              className="min-w-0 flex-1 rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-[var(--pine)] px-3 py-2 text-sm text-white" disabled={pending}>
              Send
            </button>
          </form>
        </section>
      ) : teaser ? (
        <div className="relative mb-3 w-[min(18rem,calc(100vw-2rem))] sm:w-72">
          <button
            type="button"
            onClick={() => openChat(true)}
            className="w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-2 pr-8 text-left text-xs leading-5 text-[var(--ink)] shadow-lg sm:px-4 sm:py-3 sm:text-sm sm:leading-6"
          >
            {teaser}
          </button>
          <button
            type="button"
            aria-label="Dismiss Ashlyn greeting"
            onClick={rememberTeaser}
            className="absolute right-2 top-2 grid h-6 w-6 place-items-center text-sm text-[var(--muted)]"
          >
            ×
          </button>
        </div>
      ) : null}
      <button
        ref={launcherRef}
        type="button"
        className="rounded-full bg-[var(--pine)] px-4 py-3 text-sm font-medium text-white shadow-lg"
        onClick={() => {
          if (open) closeChat();
          else openChat(false);
        }}
        aria-expanded={open}
      >
        Ask Ashlyn
      </button>
    </div>
  );
}
