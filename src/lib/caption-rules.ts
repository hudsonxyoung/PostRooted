export const CAPTION_MODES = ["ideas", "tone", "hashtags"] as const;
export const CAPTION_TONES = ["Friendly", "Playful", "Professional", "Short and direct"] as const;
export type CaptionMode = (typeof CAPTION_MODES)[number];

export const MAX_CAPTION_INPUT = 1000;

export function captionLimit(platforms: string[]): number {
  return platforms.includes("x") ? 280 : 800;
}

/** Keeps only captions that are usable as they are. The model's output is never trusted to follow the rules. */
export function usableCaptions(raw: string, limit: number): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = (parsed as { captions?: unknown } | null)?.captions;
  if (!Array.isArray(list)) return [];
  const clean = list
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length >= 2 && item.length <= limit);
  return [...new Set(clean)].slice(0, 3);
}
