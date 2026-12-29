"use client";

import { useEffect, useRef, useState } from "react";
import { OriginMenu, ProgressButton } from "@/components/motion";
import { SAMPLE_LIBRARY } from "@/lib/sample-library";

type MediaRow = {
  id: string;
  filename: string;
  mime: string;
  source: string;
  byte_size: number | null;
  duration_ms: number | null;
};

type Status = {
  demo: boolean;
  pickerKey: boolean;
  dropboxKey: string;
  dropboxOauth: boolean;
  providers: Record<string, { configured: boolean; connected: boolean; reason: string | null }>;
};

declare global {
  interface Window {
    Dropbox?: { choose: (options: Record<string, unknown>) => void };
    gapi?: { load: (name: string, cb: () => void) => void };
    google?: { picker: Record<string, unknown> };
  }
}

const SOURCES = [
  ["google-photos", "Google Photos"],
  ["google-drive", "Google Drive"],
  ["dropbox", "Dropbox"],
  ["icloud", "iCloud / Camera roll"],
] as const;

export function CloudPicker({
  demo,
  accept = "both",
  cloudLocked = false,
  onImported,
}: {
  demo: boolean;
  accept?: "image" | "video" | "both";
  cloudLocked?: boolean;
  onImported: (ids: string[]) => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mockOpen, setMockOpen] = useState(false);
  const [mockPicked, setMockPicked] = useState<string[]>([]);
  const [driveOpen, setDriveOpen] = useState(false);
  const [driveFiles, setDriveFiles] = useState<{ id: string; name: string; mimeType: string }[]>([]);
  const [drivePicked, setDrivePicked] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/cloud/status").then((response) => response.json()).then(setStatus).catch(() => undefined);
  }, []);

  async function pollJob(jobId: string) {
    for (let i = 0; i < 120; i += 1) {
      const response = await fetch(`/api/cloud/import/${jobId}`);
      const data = await response.json();
      const total = Number(data.total) || 1;
      setProgress(Math.round((Number(data.received) / total) * 100));
      if (data.status === "done") {
        await Promise.all((data.mediaIds as string[]).map((id) => makeThumb(id)));
        onImported(data.mediaIds);
        if (data.warnings) setNotice(data.warnings);
        return;
      }
      if (data.status === "failed") throw new Error(data.error || "Import failed.");
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    throw new Error("The import took too long.");
  }

  async function startImport(items: unknown[]) {
    setBusy(true);
    setNotice("");
    setProgress(4);
    try {
      const response = await fetch("/api/cloud/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not import.");
      await pollJob(data.jobId);
      setProgress(100);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import.");
    } finally {
      setBusy(false);
    }
  }

  async function openSource(source: string) {
    setNotice("");
    if (source === "icloud") {
      fileRef.current?.click();
      return;
    }
    if (demo) {
      setMockOpen(true);
      return;
    }
    if (cloudLocked) {
      setNotice("Google Photos, Drive, and Dropbox imports are included on Growth and Pro. Upgrade on Billing.");
      return;
    }
    const provider = status?.providers[source];
    if (!provider?.configured) {
      setNotice(provider?.reason || "This library is not configured.");
      return;
    }
    if (source !== "dropbox" && !provider.connected) {
      window.location.assign(`/api/cloud/${source}/start`);
      return;
    }
    if (source === "dropbox" && !provider.connected && status?.dropboxOauth) {
      window.location.assign("/api/cloud/dropbox/start");
      return;
    }
    if (source === "google-photos") {
      const started = await fetch("/api/cloud/google-photos/session", { method: "POST" });
      const session = await started.json();
      if (!started.ok) {
        setNotice(session.error || "Could not open Google Photos.");
        return;
      }
      window.open(session.pickerUri, "postrooted-photos", "width=480,height=720");
      setBusy(true);
      try {
        for (let i = 0; i < 90; i += 1) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          const poll = await fetch(`/api/cloud/google-photos/session?id=${encodeURIComponent(session.id)}`);
          const data = await poll.json();
          if (data.ready) {
            await startImport(data.items ?? []);
            return;
          }
        }
        setNotice("Google Photos selection timed out.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (source === "google-drive") {
      const listRes = await fetch("/api/cloud/picker-token");
      const listData = await listRes.json();
      if (!listRes.ok) {
        setNotice(listData.error || "Could not open Google Drive.");
        return;
      }
      setDriveFiles(listData.files ?? []);
      setDriveOpen(true);
      return;
    }
    if (source === "dropbox") {
      if (!status?.dropboxKey) {
        setNotice("Dropbox is not configured. Add DROPBOX_APP_KEY.");
        return;
      }
      await loadDropbox(status.dropboxKey);
      window.Dropbox?.choose({
        linkType: "direct",
        multiselect: true,
        extensions: accept === "image" ? ["images"] : accept === "video" ? ["video"] : ["images", "video"],
        success: (files: { id: string; name: string; link: string }[]) => {
          void startImport(files.map((file) => ({
            source: "dropbox",
            fileId: file.id,
            filename: file.name,
            url: file.link,
            video: /\.(mp4|mov|m4v|webm)$/i.test(file.name),
          })));
        },
      });
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setNotice("");
    const ids: string[] = [];
    try {
      for (const file of Array.from(files).slice(0, 12)) {
        const started = await fetch("/api/media/upload", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ filename: file.name, source: "icloud" }),
        });
        const startData = await started.json();
        if (!started.ok) throw new Error(startData.error || "Could not start the upload.");
        const chunkSize = 2 * 1024 * 1024;
        const total = Math.ceil(file.size / chunkSize);
        for (let idx = 0; idx < total; idx += 1) {
          const chunk = file.slice(idx * chunkSize, (idx + 1) * chunkSize);
          const put = await fetch(`/api/media/upload/${startData.uploadId}?idx=${idx}`, { method: "PUT", body: chunk });
          if (!put.ok) throw new Error("A chunk failed to upload.");
          setProgress(Math.round(((idx + 1) / total) * 100));
        }
        const meta = file.type.startsWith("video/") ? await readVideoMeta(file) : {};
        const done = await fetch(`/api/media/upload/${startData.uploadId}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(meta),
        });
        const saved = await done.json();
        if (!done.ok) throw new Error(saved.error || "Could not save the file.");
        ids.push(saved.id);
        if (saved.warnings?.length) setNotice(saved.warnings.join(" "));
        if (file.type.startsWith("video/")) await makeThumb(saved.id, file);
      }
      onImported(ids);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <OriginMenu label="Import from">
        <div className="flex flex-col gap-1">
          {SOURCES.map(([id, label]) => (
            <button key={id} type="button" role="menuitem" onClick={() => void openSource(id)} className="rounded-xl px-3 py-1.5 text-left text-sm hover:bg-[var(--paper)]">
              {label}
            </button>
          ))}
        </div>
      </OriginMenu>
      <p className="text-xs text-[var(--muted)]">
        iCloud / Camera roll uses this device’s file picker. On iPhone, iPad, and Mac that opens the Photos library. iCloud has no public API, so PostRooted cannot sync shared albums.
      </p>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept={accept === "video" ? "video/mp4,video/quicktime,video/webm,.mov,.mp4" : accept === "image" ? "image/*" : "image/*,video/mp4,video/quicktime,video/webm,.mov,.mp4"}
        className="hidden"
        onChange={(event) => void onFiles(event.target.files)}
      />
      {busy ? (
        <div className="h-2 overflow-hidden rounded-full bg-[var(--line)]">
          <div className="h-full bg-[var(--pine)]" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      {notice ? <p className="text-sm text-[var(--clay)]">{notice}</p> : null}
      {mockOpen ? (
        <div className="rounded-2xl border border-[var(--line)] bg-white p-3">
          <p className="text-sm">Demo picker with sample photos and the sample video.</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {SAMPLE_LIBRARY.filter((item) => accept === "both" || item.kind === accept).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMockPicked((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])}
                className={`overflow-hidden rounded-xl border ${mockPicked.includes(item.id) ? "border-[var(--pine)]" : "border-[var(--line)]"}`}
              >
                {item.kind === "video" ? (
                  <video src={`/samples/${item.file}`} muted playsInline className="h-20 w-full object-cover" />
                ) : (
                  <img src={`/samples/${item.file}`} alt={item.label} className="h-20 w-full object-cover" />
                )}
                <span className="block truncate px-1 py-1 text-[10px]">{item.label}{item.kind === "video" ? " · video" : ""}</span>
              </button>
            ))}
          </div>
          <div className="mt-3">
            <ProgressButton
              onAction={async () => {
                setMockOpen(false);
                await startImport(mockPicked.map((id) => {
                  const sample = SAMPLE_LIBRARY.find((item) => item.id === id);
                  return { source: "demo", fileId: id, filename: sample?.file ?? id, video: sample?.kind === "video" };
                }));
                return true;
              }}
            >
              Import selected
            </ProgressButton>
          </div>
        </div>
      ) : null}
      {driveOpen ? (
        <div className="rounded-2xl border border-[var(--line)] bg-white p-3">
          <p className="text-sm">Choose photos or videos from the connected Google Drive.</p>
          <ul className="mt-2 max-h-56 space-y-1 overflow-auto">
            {driveFiles
              .filter((file) => accept === "both" || (accept === "video" ? file.mimeType.startsWith("video/") : file.mimeType.startsWith("image/")))
              .map((file) => (
                <li key={file.id}>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={drivePicked.includes(file.id)}
                      onChange={() => setDrivePicked((current) => current.includes(file.id) ? current.filter((id) => id !== file.id) : [...current, file.id])}
                    />
                    {file.name}
                  </label>
                </li>
              ))}
          </ul>
          <button
            type="button"
            className="mt-3 rounded-full bg-[var(--pine)] px-3 py-1 text-sm text-white"
            onClick={() => {
              setDriveOpen(false);
              void startImport(drivePicked.map((id) => {
                const file = driveFiles.find((item) => item.id === id);
                return { source: "google-drive", fileId: id, filename: file?.name ?? id, mime: file?.mimeType, video: Boolean(file?.mimeType.startsWith("video/")) };
              }));
            }}
          >
            Import selected
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function SourceBadge({ source }: { source: string }) {
  const label = source === "google-photos" ? "Google Photos" : source === "google-drive" ? "Google Drive" : source === "dropbox" ? "Dropbox" : source === "icloud" ? "Camera roll" : source === "demo" ? "Demo" : "Upload";
  return <span className="rounded-full bg-[var(--paper)] px-2 py-0.5 text-[10px] uppercase tracking-wide text-[var(--muted)]">{label}</span>;
}

export function MediaMeta({ item }: { item: MediaRow }) {
  const size = item.byte_size
    ? item.byte_size < 1024 * 1024
      ? `${Math.max(1, Math.round(item.byte_size / 1024))} KB`
      : `${(item.byte_size / (1024 * 1024)).toFixed(1)} MB`
    : "";
  const duration = item.duration_ms ? `${Math.round(item.duration_ms / 1000)}s` : "";
  return <span className="text-xs text-[var(--muted)]">{[duration, size].filter(Boolean).join(" · ")}</span>;
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the picker."));
    document.body.appendChild(script);
  });
}

function loadDropbox(appKey: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.getElementById("dropboxjs");
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = "dropboxjs";
    script.src = "https://www.dropbox.com/static/api/2/dropins.js";
    script.setAttribute("data-app-key", appKey);
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Dropbox."));
    document.body.appendChild(script);
  });
}

async function readVideoMeta(file: File): Promise<{ durationMs?: number; width?: number; height?: number }> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
      resolve({ durationMs: Math.round(video.duration * 1000), width: video.videoWidth, height: video.videoHeight });
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => resolve({});
  });
}

async function makeThumb(id: string, file?: File) {
  const src = file ? URL.createObjectURL(file) : `/api/media/${id}`;
  await new Promise<void>((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = src;
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.2, video.duration || 0.2);
    };
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(async (blob) => {
        if (blob) {
          const params = new URLSearchParams({
            durationMs: String(Math.round((video.duration || 0) * 1000)),
            width: String(video.videoWidth || ""),
            height: String(video.videoHeight || ""),
          });
          await fetch(`/api/media/${id}/thumb?${params}`, { method: "POST", body: blob });
        }
        if (file) URL.revokeObjectURL(src);
        resolve();
      }, "image/jpeg", 0.8);
    };
    video.onerror = () => resolve();
  });
}
