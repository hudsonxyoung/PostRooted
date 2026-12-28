"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui";

const PLATFORMS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["google", "Google Business"],
  ["linkedin", "LinkedIn"],
  ["x", "X"],
] as const;

type Sample = { id: string; file: string; kind: string; label: string };

export function ComposeForm({
  connected,
  samples,
  demo,
  video = false,
}: {
  connected: string[];
  samples: readonly Sample[];
  demo: boolean;
  video?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [pending, setPending] = useState(false);
  const [caption, setCaption] = useState("");
  const [format, setFormat] = useState(video ? "video" : "photo");
  const [picked, setPicked] = useState<string[]>(video ? ["coffee-pour"] : ["coffee"]);
  const [preview, setPreview] = useState("instagram");

  const chosen = useMemo(() => samples.filter((sample) => picked.includes(sample.id)), [picked, samples]);
  const soon = new Date(Date.now() + 2 * 60 * 1000);
  const localValue = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  function toggle(id: string) {
    setPicked((current) => {
      if (format !== "carousel") return [id];
      return current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 4);
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const local = String(form.get("scheduledAt") ?? "");
    if (local) form.set("scheduledAt", new Date(local).toISOString());
    if (format !== "text") {
      for (const id of picked) form.append("sampleIds", id);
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

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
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
      {format === "text" ? null : (
        <div>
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
          <label className="mt-3 block text-sm">
            Or upload your own
            <input name="media" type="file" accept={video ? "video/*" : "image/*"} className="mt-1 block w-full text-sm" />
          </label>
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
          {chosen[0]?.kind === "video" ? (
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
        <input name="scheduledAt" type="datetime-local" defaultValue={localValue} required className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      <label className="block text-sm">
        Tracked destination (optional)
        <input name="destination" type="url" placeholder="https://your-site.com/offer" className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2" />
      </label>
      {error ? <p className="text-sm text-[var(--clay)]">{error}</p> : null}
      {toast ? <p className="text-sm text-[var(--pine)]">{toast}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Scheduling…" : "Publish / Schedule"}</Button>
    </form>
  );
}
