import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

const SOCIAL = new Set(["instagram", "facebook", "tiktok", "google", "linkedin", "x"]);

export function IntegrationLogo({ logo }: { logo: string }) {
  if (SOCIAL.has(logo)) return <SocialMark platform={logo as PlatformId} />;
  const label = logo.slice(0, 1).toUpperCase();
  const tone =
    logo === "dropbox" ? "#0061FF" :
    logo === "stripe" ? "#635BFF" :
    logo === "resend" ? "#1c1714" :
    logo === "google-photos" || logo === "google-drive" ? "#1f6b4a" :
    "#b85c38";
  return (
    <span className="grid h-10 w-10 place-items-center rounded-2xl text-sm font-medium text-white" style={{ background: tone }} aria-hidden="true">
      {logo === "google-photos" ? "GP" : logo === "google-drive" ? "GD" : logo === "camera-roll" ? "CR" : logo === "pixel" ? "Px" : logo === "webhook" ? "Wh" : label}
    </span>
  );
}

function SocialMark({ platform }: { platform: PlatformId }) {
  const color = PLATFORM_META[platform].color;
  if (platform === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="1" fill={color} />
      </svg>
    );
  }
  if (platform === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill={color} />
        <path d="M13.2 19v-6h2l.3-2.3h-2.3V9.2c0-.7.2-1.1 1.2-1.1H16V6.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.7v1.9H8.2V14h2v5h3z" fill="white" />
      </svg>
    );
  }
  if (platform === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
        <path d="M14 4c.4 2.4 1.8 4 4.2 4.3v2.5c-1.5 0-2.8-.5-4-1.4v5.7c0 3-2.3 5.2-5.2 5.2S3.8 18.1 3.8 15.1 6.1 9.9 9 9.9c.4 0 .8 0 1.1.1v2.7c-.3-.1-.7-.2-1.1-.2-1.5 0-2.6 1.2-2.6 2.6s1.1 2.6 2.6 2.6 2.6-1.1 2.6-2.6V4H14z" fill={color} />
      </svg>
    );
  }
  if (platform === "google") {
    return (
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
        <path d="M12 11.2v2.7h4.6c-.2 1.2-1.4 3.4-4.6 3.4-2.8 0-5-2.3-5-5.1s2.2-5.1 5-5.1c1.6 0 2.6.7 3.2 1.2l2.2-2.1C16.1 4.9 14.3 4 12 4 7.9 4 4.6 7.3 4.6 11.4S7.9 18.8 12 18.8c4.6 0 7.6-3.2 7.6-7.7 0-.5 0-.9-.1-1.3H12z" fill={color} />
      </svg>
    );
  }
  if (platform === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" fill={color} />
        <path d="M8 10.2H5.8V18H8v-7.8zM6.9 6.2A1.3 1.3 0 1 0 6.9 8.8 1.3 1.3 0 0 0 6.9 6.2zM18.2 18h-2.2v-4.1c0-1.1-.4-1.8-1.4-1.8-.8 0-1.2.5-1.4 1-.1.2-.1.5-.1.8V18H10.9s0-7.1 0-7.8H13v1.1c.4-.6 1.1-1.4 2.6-1.4 1.9 0 3.3 1.2 3.3 3.9V18z" fill="white" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
      <path d="M4 4h4.2l4 5.5L16.8 4H20l-6.2 7.4L20.2 20H16l-4.3-5.9L7.2 20H4l6.5-7.8L4 4z" fill={color} />
    </svg>
  );
}
