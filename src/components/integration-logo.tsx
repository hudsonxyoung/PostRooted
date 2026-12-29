import { PlatformMark } from "@/components/platform-marks";
import type { PlatformId } from "@/lib/platforms";

const SOCIAL = new Set(["instagram", "facebook", "tiktok", "google", "linkedin", "x"]);

export function IntegrationLogo({ logo }: { logo: string }) {
  if (SOCIAL.has(logo)) return <PlatformMark platform={logo as PlatformId} className="h-10 w-10" />;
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
