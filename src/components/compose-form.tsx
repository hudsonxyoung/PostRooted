"use client";

import { zoneName } from "@/lib/plain";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { bestTimesNote, Stars } from "@/components/best-times";
import { CaptionHelper } from "@/components/caption-helper";
import { CloudPicker, MediaMeta, SourceBadge } from "@/components/cloud-picker";
import { Button } from "@/components/ui";
import { hourLabel, nextAt, type BestTimes } from "@/lib/best-times";

const PLATFORMS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["google", "Google Business"],
  ["linkedin", "LinkedIn"],
  ["x", "X"],
] as const;

type Sample = { id: string; file: string; kind: string; label: string };
type LibraryItem = {
  id: string;
  filename: string;
  mime: string;
  source: string;
  byte_size: number | null;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
};

function localInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function ComposeForm({
  connected,
  samples,
  demo,
  video = false,
  cloudLocked = false,
  best,
  timeZone,
  startHour = null,
}: {
  connected: string[];
  samples: readonly Sample[];
  demo: boolean;
  video?: boolean;
  cloudLocked?: boolean;
  best: BestTimes;
  timeZone: string;
  startHour?: number | null;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pending, setPending] = useState(false);
  const [caption, setCaption] = useState("");
  const [format, setFormat] = useState(video ? "video" : "photo");
  const [picked, setPicked] = useState<string[]>(video ? ["coffee-pour"] : ["coffee"]);
  const [libraryPicked, setLibraryPicked] = useState<string[]>([]);
  const [library, setLibrary] = useState<LibraryItem[]>([]);
  const [preview, setPreview] = useState("instagram");

  const chosen = useMemo(() => samples.filter((sample) => picked.includes(sample.id)), [picked, samples]);
  const chosenLibrary = useMemo(() => library.filter((item) => libraryPicked.includes(item.id)), [library, libraryPicked]);
  const visibleLibrary = library.filter((item) => {
    if (video) return item.mime.startsWith("video/");
    if (format === "photo" || format === "carousel") return item.mime.startsWith("image/") && item.mime !== "image/svg+xml";
    return item.mime.startsWith("image/") || item.mime.startsWith("video/");
  });
  const [publishAt, setPublishAt] = useState(() =>
    localInput(startHour == null ? new Date(Date.now() + 2 * 60 * 1000) : nextAt(startHour, timeZone, new Date())),
  );

  async function reloadLibrary() {
    const response = await fetch("/api/media");
    const data = await response.json();
    setLibrary((data.media ?? []).filter((item: LibraryItem) => (item.mime.startsWith("image/") && item.mime !== "image/svg+xml") || item.mime.startsWith("video/")));
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/media")
      .then((response) => response.json())
      .then((data: { media?: LibraryItem[] }) => {
        if (cancelled) return;
        setLibrary((data.media ?? []).filter((item) => (item.mime.startsWith("image/") && item.mime !== "image/svg+xml") || item.mime.startsWith("video/")));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(id: string) {
    setLibraryPicked([]);
    setPicked((current) => {
      if (format !== "carousel") return [id];
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4);
    });
  }

  function toggleLibrary(id: string) {
    setPicked([]);
    setLibraryPicked((current) => {
      if (format !== "carousel") return [id];
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4);
    });
  }

  const warnings = useMemo(() => {
    const item = chosenLibrary[0];
    if (!item?.mime.startsWith("video/")) return [];
    const next: string[] = [];
    const seconds = (item.duration_ms ?? 0) / 1000;
    if (seconds > 90) next.push("Instagram Reels are safest at 90 seconds or less.");
    if (seconds > 180) next.push("YouTube Shorts are limited to 3 minutes.");
    if (seconds > 600) next.push("TikTok clips over 10 minutes may be rejected.");
    if ((item.byte_size ?? 0) > 100 * 1024 * 1024) next.push("This file is over 100 MB. Some platforms reject large videos.");
    if (item.width && item.height) {
      const ratio = item.width / item.height;
      if (ratio < 0.5 || ratio > 0.7) next.push("Reels, TikTok, and Shorts work best at a 9:16 vertical frame.");
    }
    if (item.mime === "video/quicktime") next.push("MOV files are stored as uploaded. Some platforms prefer MP4.");
    return next;
  }, [chosenLibrary]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const local = String(form.get("scheduledAt") ?? "");
    if (local) form.set("scheduledAt", new Date(local).toISOString());
    if (format !== "text") {
      if (libraryPicked.length) {
        for (const id of libraryPicked) form.append("mediaIds", id);
      } else {
        for (const id of picked) form.append("sampleIds", id);
      }
    }
    const response = await fetch("/api/posts", { method: "POST", body: form });
    const data = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not schedule the post.");
      return;
    }
    setToast(demo ? "Demo mode, nothing is actually posted. The sample post is on the calendar." : "Post scheduled.");
    router.push("/app/calendar");
    router.refresh();
  }

  const previewItem = chosenLibrary[0];

  return (
    <form ref={formRef} className="space-y-4" onSubmit={onSubmit}>
      {video ? null : (
        <div className="flex flex-wrap gap-2">
          {["photo", "carousel", "text"].map((item) => (
            <button key={item} type="button" onClick={() => setFormat(item)} className={`rounded-full px-3 py-1 text-sm ${format === item ? "bg-[var(--pine)] text-white" : "border border-[var(--line)]"}`}>
              {item}
            </button>
          ))}
        </div>
      )}
      <label className="block text-sm">
        Caption
        <textarea name="caption" required rows={4} value={caption} onChange={(event) => setCaption(event.target.value)} className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      <CaptionHelper
        caption={caption}
        platforms={() => (formRef.current ? new FormData(formRef.current).getAll("platforms").map(String) : [])}
        onUse={setCaption}
      />
      {format === "text" ? null : (
        <div className="space-y-3">
          <CloudPicker
            demo={demo}
            cloudLocked={cloudLocked}
            accept={video || format === "video" ? "video" : "image"}
            onImported={(ids) => {
              void reloadLibrary();
              setPicked([]);
              setLibraryPicked(format === "carousel" ? ids.slice(0, 4) : ids.slice(0, 1));
            }}
          />
          <p className="text-sm">{video ? "Sample video" : "Sample library"}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {samples.map((sample) => (
              <button key={sample.id} type="button" onClick={() => toggle(sample.id)} className={`overflow-hidden rounded-2xl border ${picked.includes(sample.id) ? "border-[var(--pine)]" : "border-[var(--line)]"}`}>
                {sample.kind === "video" ? (
                  <video src={`/samples/${sample.file}`} muted playsInline preload="metadata" className="h-24 w-full object-cover" />
                ) : (
                  <img src={`/samples/${sample.file}`} alt={sample.label} loading="lazy" className="h-24 w-full object-cover" />
                )}
              </button>
            ))}
          </div>
          {library.length ? (
            <div>
              <p className="text-sm">Workspace library</p>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {visibleLibrary.map((item) => (
                  <button key={item.id} type="button" onClick={() => toggleLibrary(item.id)} className={`overflow-hidden rounded-2xl border ${libraryPicked.includes(item.id) ? "border-[var(--pine)]" : "border-[var(--line)]"}`}>
                    {item.mime.startsWith("video/") ? (
                      <video src={`/api/media/${item.id}`} muted playsInline preload="metadata" className="h-24 w-full object-cover" />
                    ) : (
                      <img src={`/api/media/${item.id}`} alt={item.filename} className="h-24 w-full object-cover" />
                    )}
                    <span className="block truncate px-1 py-1 text-[10px]">{item.filename}</span>
                    <span className="flex justify-center pb-1"><SourceBadge source={item.source} /></span>
                    <span className="block pb-1"><MediaMeta item={item} /></span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {warnings.map((warning) => (
            <p key={warning} className="text-sm text-[var(--clay)]">{warning}</p>
          ))}
        </div>
      )}
      {video ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Cover photo
            <select name="coverSampleId" className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2">
              <option value="coffee">Latte art</option>
              <option value="cafe">Coffee bar</option>
            </select>
          </label>
          <label className="text-sm">Trim start (sec)
            <input name="trimStart" type="number" min="0" defaultValue="0" className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" />
          </label>
          <label className="text-sm">Trim end (sec)
            <input name="trimEnd" type="number" min="1" defaultValue="6" className="mt-1 w-full rounded-xl border border-[var(--line)] px-3 py-2" />
          </label>
        </div>
      ) : null}
      <fieldset>
        <legend className="text-sm">Platforms</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PLATFORMS.map(([id, label]) => (
            <label key={id} className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm">
              <input type="checkbox" name="platforms" value={id} defaultChecked={connected.includes(id)} disabled={!connected.includes(id)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="rounded-3xl border border-[var(--line)] bg-[var(--paper)] p-4">
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setPreview(id)} className={`rounded-full px-3 py-1 text-xs ${preview === id ? "bg-[var(--pine)] text-white" : "bg-white"}`}>{label}</button>
          ))}
        </div>
        <div className={`mx-auto mt-4 overflow-hidden rounded-[2rem] border border-[var(--line)] bg-white ${video || preview === "tiktok" || preview === "instagram" ? "max-w-[240px]" : "max-w-sm"}`}>
          {previewItem?.mime.startsWith("video/") ? (
            <video src={`/api/media/${previewItem.id}`} muted playsInline controls className="aspect-[9/16] w-full object-cover" />
          ) : previewItem ? (
            <img src={`/api/media/${previewItem.id}`} alt="" className="aspect-square w-full object-cover" />
          ) : chosen[0]?.kind === "video" ? (
            <video src={`/samples/${chosen[0].file}`} muted playsInline controls className="aspect-[9/16] w-full object-cover" />
          ) : chosen[0] ? (
            <img src={`/samples/${chosen[0].file}`} alt="" className="aspect-square w-full object-cover" />
          ) : (
            <div className="grid aspect-square place-items-center text-sm text-[var(--muted)]">Text post</div>
          )}
          <p className="p-3 text-sm">{caption || "Your caption preview"}</p>
          <p className="px-3 pb-3 text-xs text-[var(--muted)]">{preview === "tiktok" ? "TikTok / Reels preview" : `${preview} preview`}</p>
        </div>
      </div>
      <label className="block text-sm">
        Publish at
        <input name="scheduledAt" type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      <div className="text-sm">
        <p className="font-semibold">Best times to post</p>
        <p className="mt-0.5 text-[var(--muted)]">
          {bestTimesNote(best)}
          {best.times.length ? ` Hours are in ${zoneName(timeZone)}.` : null}
        </p>
        {best.times.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {best.times.map((time) => (
              <button
                key={time.hour}
                type="button"
                className="flex items-center gap-2 rounded-md border border-[var(--line)] bg-white px-3 py-1.5 hover:border-[var(--pine)]"
                onClick={() => setPublishAt(localInput(nextAt(time.hour, timeZone, new Date())))}
              >
                {hourLabel(time.hour)} <Stars count={time.stars} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <label className="block text-sm">
        Tracked destination (optional)
        <input name="destination" type="url" placeholder="Your website address" className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
      {toast ? <p className="text-sm text-[var(--pine)]">{toast}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Scheduling…" : "Publish or schedule"}</Button>
    </form>
  );
}
