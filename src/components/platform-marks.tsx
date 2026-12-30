import { useId } from "react";
import { socialIntegrations } from "@/lib/integrations";
import type { PlatformId } from "@/lib/platforms";

const TIKTOK_NOTE =
  "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z";

// The id keeps each Instagram gradient separate when many logos share a page.
const SHAPES: Record<PlatformId, (id: string) => React.ReactNode> = {
  instagram: (id) => (
    <>
      <defs>
        <radialGradient id={id} cx="0.3" cy="1.05" r="1.15">
          <stop offset="0" stopColor="#FFDD55" />
          <stop offset="0.25" stopColor="#FF9A3D" />
          <stop offset="0.5" stopColor="#FF543E" />
          <stop offset="0.72" stopColor="#C837AB" />
          <stop offset="1" stopColor="#5B51D8" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#${id})`} />
      <rect x="4.5" y="4.5" width="15" height="15" rx="4.4" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.6" fill="none" stroke="white" strokeWidth="1.8" />
      <circle cx="16.4" cy="7.6" r="1.1" fill="white" />
    </>
  ),
  facebook: () => (
    <>
      <circle cx="12" cy="12" r="11" fill="white" />
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" fill="#1877F2" />
    </>
  ),
  tiktok: () => (
    <>
      <path d={TIKTOK_NOTE} fill="#25F4EE" transform="translate(-0.8 -0.6)" />
      <path d={TIKTOK_NOTE} fill="#FE2C55" transform="translate(0.8 0.6)" />
      <path d={TIKTOK_NOTE} fill="#111111" />
    </>
  ),
  google: () => (
    <>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </>
  ),
  linkedin: () => (
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" fill="#0A66C2" />
  ),
  x: () => (
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" fill="#111111" />
  ),
};

export function PlatformMark({ platform, className = "h-7 w-7" }: { platform: PlatformId; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="-2 -2 28 28" className={className} aria-hidden="true">
      {SHAPES[platform](id)}
    </svg>
  );
}

/** Logos only. The names stay for screen readers and as a tooltip. */
export function PlatformMarks() {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-8 gap-y-5 px-6 sm:gap-x-12">
      {socialIntegrations().map((item) => (
        <span key={item.id} role="img" aria-label={item.name} title={item.name}>
          <PlatformMark platform={item.logo as PlatformId} className="h-11 w-11" />
        </span>
      ))}
    </div>
  );
}
