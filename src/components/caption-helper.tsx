"use client";

import { useState } from "react";
import { CAPTION_TONES, type CaptionMode } from "@/lib/caption-rules";

const BUTTON = "rounded-md border border-[var(--line)] bg-white px-3 py-1.5 text-sm hover:border-[var(--pine)] disabled:opacity-50";

export function CaptionHelper({ caption, platforms, onUse }: { caption: string; platforms: () => string[]; onUse: (caption: string) => void }) {
  const [about, setAbout] = useState("");
  const [tone, setTone] = useState<string>(CAPTION_TONES[0]);
  const [busy, setBusy] = useState<CaptionMode | null>(null);
  const [error, setError] = useState("");
  const [ideas, setIdeas] = useState<string[]>([]);

  async function run(mode: CaptionMode) {
    setBusy(mode);
    setError("");
    setIdeas([]);
    try {
      const response = await fetch("/api/captions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, text: mode === "ideas" ? about : caption, tone, platforms: platforms() }),
      });
      const data = (await response.json()) as { captions?: string[]; error?: string };
      if (response.ok && data.captions?.length) setIdeas(data.captions);
      else setError(data.error ?? "Ashlyn couldn't write that one.");
    } catch {
      setError("Could not reach Ashlyn. Check your connection and try again.");
    }
    setBusy(null);
  }

  const written = caption.trim().length >= 3;
  return (
    <section aria-label="Caption help from Ashlyn" className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4 text-sm">
      <label className="block font-semibold" htmlFor="caption-about">Stuck? Tell Ashlyn what the post is about</label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id="caption-about"
          value={about}
          maxLength={1000}
          placeholder="Maple latte is back on Friday"
          className="min-w-0 flex-1 basis-56 rounded-md border border-[var(--line)] bg-white px-3 py-1.5"
          onChange={(event) => setAbout(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            if (!busy && about.trim().length >= 3) void run("ideas");
          }}
        />
        <button type="button" className={BUTTON} disabled={busy !== null || about.trim().length < 3} onClick={() => run("ideas")}>
          {busy === "ideas" ? "Writing…" : "Write 3 caption ideas"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="caption-tone">Tone</label>
        <select id="caption-tone" value={tone} onChange={(event) => setTone(event.target.value)} className="rounded-md border border-[var(--line)] bg-white px-2 py-1.5">
          {CAPTION_TONES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button type="button" className={BUTTON} disabled={busy !== null || !written} onClick={() => run("tone")}>{busy === "tone" ? "Rewriting…" : "Change tone"}</button>
        <button type="button" className={BUTTON} disabled={busy !== null || !written} onClick={() => run("hashtags")}>{busy === "hashtags" ? "Adding…" : "Add hashtags"}</button>
        {written ? null : <span className="text-xs text-[var(--muted)]">Write a caption above to use these two.</span>}
      </div>
      <div aria-live="polite">
        {error ? <p className="mt-3 text-[var(--clay)]">{error}</p> : null}
        {ideas.length ? (
          <>
            <ul className="mt-3 divide-y divide-[var(--line)] rounded-md border border-[var(--line)] bg-white">
              {ideas.map((idea) => (
                <li key={idea} className="flex items-start gap-3 p-3">
                  <p className="min-w-0 flex-1 whitespace-pre-line break-words leading-6">{idea}</p>
                  <button
                    type="button"
                    className="shrink-0 font-medium text-[var(--pine)] underline underline-offset-4"
                    onClick={() => {
                      onUse(idea);
                      setIdeas([]);
                    }}
                  >
                    Use this
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-[var(--muted)]">Written by AI. Check the details before you post.</p>
          </>
        ) : null}
      </div>
    </section>
  );
}
