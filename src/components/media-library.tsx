"use client";

import { useEffect, useState } from "react";
import { CloudPicker, MediaMeta, SourceBadge } from "@/components/cloud-picker";
import { HoldConfirm, SearchExpand } from "@/components/motion";

type MediaRow = {
  id: string;
  filename: string;
  mime: string;
  source: string;
  byte_size: number | null;
  duration_ms: number | null;
};

export function MediaLibrary({ demo, cloudLocked = false }: { demo: boolean; cloudLocked?: boolean }) {
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [query, setQuery] = useState("");

  async function reload() {
    const response = await fetch("/api/media");
    const data = await response.json();
    setMedia(data.media ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/media")
      .then((response) => response.json())
      .then((data: { media?: MediaRow[] }) => {
        if (!cancelled) setMedia(data.media ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <CloudPicker demo={demo} cloudLocked={cloudLocked} onImported={() => void reload()} />
      <SearchExpand value={query} onChange={setQuery} placeholder="Search media" />
      <div className="grid gap-3 sm:grid-cols-3">
        {media.filter((item) => item.filename.toLowerCase().includes(query.trim().toLowerCase())).map((item) => (
          <div key={item.id} className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
            {item.mime.startsWith("video/") ? (
              <video src={`/api/media/${item.id}`} poster={`/api/media/${item.id}/thumb`} muted playsInline controls className="h-36 w-full object-cover" />
            ) : item.mime.startsWith("image/") ? (
              <img src={`/api/media/${item.id}`} alt={item.filename} className="h-36 w-full object-cover" />
            ) : (
              <div className="grid h-36 place-items-center text-sm text-[var(--muted)]">{item.filename}</div>
            )}
            <div className="space-y-1 p-3">
              <p className="truncate text-sm">{item.filename}</p>
              <div className="flex items-center justify-between gap-2">
                <SourceBadge source={item.source} />
                <MediaMeta item={item} />
                <HoldConfirm
                  label="Hold to delete"
                  confirmLabel={`Delete ${item.filename}?`}
                  onConfirm={async () => {
                    await fetch("/api/media", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: item.id }) });
                    await reload();
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
