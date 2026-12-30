import { writeCaptions } from "@/lib/ashlyn-captions";
import { maskSecrets } from "@/lib/ashlyn-guard";
import { assertWritable, requireBusiness } from "@/lib/auth";
import { CAPTION_MODES, CAPTION_TONES, captionLimit, MAX_CAPTION_INPUT, type CaptionMode } from "@/lib/caption-rules";
import { requireActivePlan } from "@/lib/plan-access";
import { allowHit } from "@/lib/rate-limit";
import { routeError } from "@/lib/route-error";
import { requireVerified } from "@/lib/verify";

const BUSINESS_HOURLY = 30;
const DEMO_HOURLY = 10;
const DEMO_GLOBAL_HOURLY = 60;
const GLOBAL_AI_HOURLY = 400;
const GLOBAL_AI_DAILY = 2000;

export async function POST(request: Request) {
  try {
    const ctx = await requireBusiness();
    assertWritable(ctx);
    const blocked = (await requireVerified(ctx)) ?? requireActivePlan(ctx);
    if (blocked) return blocked;

    const body = (await request.json().catch(() => null)) as { mode?: string; text?: string; tone?: string; platforms?: unknown } | null;
    const mode = CAPTION_MODES.find((item) => item === body?.mode) as CaptionMode | undefined;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const tone = CAPTION_TONES.find((item) => item === body?.tone) ?? null;
    if (!mode || (mode === "tone" && !tone)) return Response.json({ error: "Choose what Ashlyn should do." }, { status: 400 });
    if (text.length < 3) {
      return Response.json({ error: mode === "ideas" ? "Tell Ashlyn what the post is about first." : "Write a caption first." }, { status: 400 });
    }
    if (text.length > MAX_CAPTION_INPUT) return Response.json({ error: `Keep it under ${MAX_CAPTION_INPUT} characters.` }, { status: 400 });

    const apiKey = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
    const unavailable = () => Response.json({ error: "Ashlyn can't write captions right now. Please try again later." }, { status: 503 });
    if (!apiKey || process.env.ASHLYN_AI_DISABLED === "1") return unavailable();

    const allowed = ctx.demo
      ? (await allowHit(`captions:demo:${ctx.user.id}`, DEMO_HOURLY, "1 hour")) && (await allowHit("captions:demo", DEMO_GLOBAL_HOURLY, "1 hour"))
      : await allowHit(`captions:${ctx.business.id}`, BUSINESS_HOURLY, "1 hour");
    if (!allowed) return Response.json({ error: "That's a lot of captions for one hour. Please try again later." }, { status: 429 });
    // The same ceilings as Ashlyn's chat, so the two together cannot run up the AI bill.
    if (!(await allowHit("ai:global", GLOBAL_AI_HOURLY, "1 hour"))) return unavailable();
    if (!(await allowHit(`ai:day:${new Date().toISOString().slice(0, 10)}`, GLOBAL_AI_DAILY, "2 days"))) return unavailable();

    const platforms = Array.isArray(body?.platforms) ? body.platforms.map(String) : [];
    const captions = await writeCaptions(apiKey, {
      mode,
      business: ctx.business.name,
      text: maskSecrets(text),
      tone,
      limit: captionLimit(platforms),
    }).catch(() => null);
    if (captions === null) return unavailable();
    if (!captions.length) return Response.json({ error: "Ashlyn couldn't write that one. Try again, or describe it a different way." }, { status: 422 });
    return Response.json({ captions });
  } catch (error) {
    return routeError(error, "Could not write captions.");
  }
}
