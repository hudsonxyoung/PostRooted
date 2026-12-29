"use client";

// Interactive example calendar for the homepage. All content is static sample data.
import { useState } from "react";
import { FaFacebook, FaGoogle, FaInstagram, FaLinkedin, FaTiktok, FaXTwitter } from "react-icons/fa6";

const PLATFORMS = {
  instagram: { name: "Instagram", Icon: FaInstagram, color: "#C13584" },
  facebook: { name: "Facebook", Icon: FaFacebook, color: "#1877F2" },
  tiktok: { name: "TikTok", Icon: FaTiktok, color: "#111111" },
  google: { name: "Google Business Profile", Icon: FaGoogle, color: "#4285F4" },
  linkedin: { name: "LinkedIn", Icon: FaLinkedin, color: "#0A66C2" },
  x: { name: "X", Icon: FaXTwitter, color: "#111111" },
};
type PlatformKey = keyof typeof PLATFORMS;
type Kind = "photo" | "video";
type Post = { date: number; at: number; kind: Kind; on: PlatformKey[]; text: string; media?: string };

// Dates are days in January 2027. "at" is the hour on a 24-hour clock.
// Posts in the featured week (4 to 10) each have their own picture.
const POSTS: Post[] = [
  { date: 4, at: 9, kind: "photo", media: "coffee", on: ["instagram", "facebook"], text: "New week, fresh start. Come say hello and tell us what you're working toward this January. #MondayMotivation #ShopLocal" },
  { date: 5, at: 11.5, kind: "photo", media: "boutique", on: ["instagram", "tiktok"], text: "New arrivals just hit the shelves. We spent the weekend unpacking, steaming, and arguing over which color goes first. #NewArrivals #SmallBusiness" },
  { date: 6, at: 8.5, kind: "photo", media: "pastry", on: ["facebook", "google"], text: "Warm and flaky, while it lasts. #FreshBaked #TreatYourself" },
  { date: 7, at: 14, kind: "photo", media: "garden", on: ["linkedin", "facebook"], text: "A look at what's growing behind the scenes. Good things take a little patience, and we have been checking on these every morning. #BehindTheScenes #Growth" },
  { date: 8, at: 8.5, kind: "video", media: "coffee-pour", on: ["tiktok", "instagram"], text: "Sound on for the best part of the morning. #SlowPour #MorningRoutine" },
  { date: 8, at: 13, kind: "photo", media: "salon", on: ["instagram", "x"], text: "A little reset before the weekend. We have a few openings left this afternoon, so grab one while you can. #SelfCare #FridayFeeling" },
  { date: 9, at: 10, kind: "photo", media: "bakery", on: ["instagram", "facebook"], text: "Weekend lineup is ready. Which one are you reaching for first? Tell us in the comments. #WeekendVibes #SweetTooth" },
  { date: 10, at: 16, kind: "photo", media: "cafe", on: ["google", "facebook"], text: "Thanks for a great week. Here's where to find us and what's coming next. #ThankYou #SupportLocal" },
  { date: 1, at: 10, kind: "photo", on: ["instagram"], text: "Happy New Year! #2027" },
  { date: 12, at: 9, kind: "video", on: ["tiktok"], text: "Meet the team in 20 seconds. #MeetTheTeam" },
  { date: 14, at: 12, kind: "photo", on: ["facebook", "google"], text: "Midweek favorite, back again. #CustomerFavorite" },
  { date: 16, at: 10, kind: "photo", on: ["instagram", "x"], text: "Saturday plans? #Weekend" },
  { date: 19, at: 11, kind: "photo", on: ["linkedin"], text: "What we learned this month. #SmallBusiness" },
  { date: 22, at: 15, kind: "video", on: ["instagram", "tiktok"], text: "Before and after. #Transformation" },
  { date: 26, at: 9, kind: "photo", on: ["facebook"], text: "Something new is on the way. #ComingSoon" },
  { date: 29, at: 13, kind: "photo", on: ["instagram", "google"], text: "Customer spotlight. #Community" },
];

const WEEK = [4, 5, 6, 7, 8, 9, 10];
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FIRST_HOUR = 8;
const HOUR_HEIGHT = 64;
const HOURS = Array.from({ length: 11 }, (_, index) => FIRST_HOUR + index);

const dayName = (date: number) => DAY_NAMES[(date + 3) % 7]; // January 1, 2027 is a Friday.

function clock(at: number) {
  const hour = Math.floor(at);
  const minutes = String(Math.round((at - hour) * 60)).padStart(2, "0");
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

function Icons({ on }: { on: PlatformKey[] }) {
  return (
    <span className="flex gap-1.5">
      {on.map((key) => {
        const { name, Icon, color } = PLATFORMS[key];
        return (
          <span key={key} title={name}>
            <Icon role="img" aria-label={name} className="h-3.5 w-3.5" style={{ color }} />
          </span>
        );
      })}
    </span>
  );
}

function Media({ post, className }: { post: Post; className: string }) {
  if (!post.media) return null;
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded ${className}`}>
      <img src={`/samples/${post.media}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
      {post.kind === "video" ? (
        <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 text-[10px] font-bold text-white">Video</span>
      ) : null}
    </span>
  );
}

const tile = "rounded-lg border border-l-4 border-[var(--line)] border-l-[var(--pine)] bg-white";
const control = "rounded-lg border border-[var(--line)] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[var(--paper)]";

function WeekCard({ post }: { post: Post }) {
  return (
    <div className={`${tile} flex h-full flex-col overflow-hidden p-1.5`}>
      <p className="text-[11px] font-bold text-[var(--pine)]">{clock(post.at)}</p>
      <Media post={post} className="my-1 h-16 w-full" />
      <p className="line-clamp-3 text-xs leading-4">{post.text}</p>
      <div className="mt-auto pt-1"><Icons on={post.on} /></div>
    </div>
  );
}

function ListCard({ post }: { post: Post }) {
  return (
    <div className={`${tile} flex gap-3 p-2`}>
      <Media post={post} className="h-20 w-20 sm:h-24 sm:w-32" />
      <div className="min-w-0">
        <p className="text-xs font-bold text-[var(--pine)]">{clock(post.at)} · {post.kind === "video" ? "Video" : "Photo post"}</p>
        <p className="mt-1 line-clamp-2 text-sm leading-5">{post.text}</p>
        <div className="mt-2"><Icons on={post.on} /></div>
      </div>
    </div>
  );
}

export function CalendarDemo() {
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [day, setDay] = useState(8);
  const [panel, setPanel] = useState<"filters" | "assist" | null>(null);
  const [picked, setPicked] = useState<PlatformKey[]>([]);
  const [kind, setKind] = useState<"all" | Kind>("all");

  const shown = POSTS.filter((post) => (kind === "all" || post.kind === kind) && (!picked.length || post.on.some((key) => picked.includes(key))));
  const on = (date: number) => shown.filter((post) => post.date === date).sort((a, b) => a.at - b.at);
  const filterCount = picked.length + (kind === "all" ? 0 : 1);
  const title = view === "month" ? "January 2027" : view === "week" ? "January 4 to 10, 2027" : `${dayName(day)}, January ${day}`;
  const toggle = (next: "filters" | "assist") => setPanel(panel === next ? null : next);

  const list = (date: number) => (
    <ol className="space-y-2">
      {on(date).length ? on(date).map((post) => <li key={post.at}><ListCard post={post} /></li>) : <li className="py-3 text-sm text-[var(--muted)]">No posts match on this day.</li>}
    </ol>
  );

  return (
    <figure className="mt-12">
      <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-[var(--line)] bg-[var(--paper-2)] px-4 py-2" aria-hidden="true">
          {["#d9776a", "#d9b44a", "#6aa876"].map((color) => <span key={color} className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />)}
          <span className="ml-3 rounded bg-white px-3 py-0.5 text-xs text-[var(--muted)]">PostRooted calendar</span>
        </div>
        <div className="flex">
          <div className="hidden w-40 shrink-0 bg-[var(--pine-dark)] p-3 text-sm text-white xl:block" aria-hidden="true">
            <p className="serif mb-4 text-base">PostRooted</p>
            {["Calendar", "Posts", "Analytics", "Links", "Email"].map((item, index) => (
              <p key={item} className={`rounded-lg px-3 py-1.5 ${index === 0 ? "bg-white/15 font-bold" : "text-white/70"}`}>{item}</p>
            ))}
          </div>
          <div className="min-w-0 flex-1 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="serif mr-auto text-lg">{title}</p>
              {view === "day" ? (
                <>
                  <button type="button" className={control} disabled={day === 4} onClick={() => setDay(day - 1)}>Previous</button>
                  <button type="button" className={control} disabled={day === 10} onClick={() => setDay(day + 1)}>Next</button>
                </>
              ) : null}
              <div className="flex rounded-lg border border-[var(--line)] bg-white p-0.5" role="group" aria-label="Calendar view">
                {(["day", "week", "month"] as const).map((name) => (
                  <button key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)} className={`rounded-md px-3 py-1 text-sm font-medium capitalize ${view === name ? "bg-[var(--pine)] text-white" : ""}`}>{name}</button>
                ))}
              </div>
              <button type="button" className={control} aria-expanded={panel === "filters"} onClick={() => toggle("filters")}>
                Filters{filterCount ? ` (${filterCount})` : ""}
              </button>
              <button type="button" aria-expanded={panel === "assist"} onClick={() => toggle("assist")} className="rounded-lg bg-[var(--gold)] px-3 py-1.5 text-sm font-bold">AI assist</button>
            </div>

            {panel === "filters" ? (
              <div className="mt-3 space-y-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Platforms">
                  <span className="w-20 text-sm font-bold">Platform</span>
                  {(Object.keys(PLATFORMS) as PlatformKey[]).map((key) => {
                    const { name, Icon, color } = PLATFORMS[key];
                    const active = picked.includes(key);
                    return (
                      <button key={key} type="button" aria-pressed={active} onClick={() => setPicked(active ? picked.filter((item) => item !== key) : [...picked, key])} className={`${control} flex items-center gap-1.5 ${active ? "!border-[var(--pine)] ring-1 ring-[var(--pine)]" : ""}`}>
                        <Icon aria-hidden="true" style={{ color }} />{name}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Content type">
                  <span className="w-20 text-sm font-bold">Type</span>
                  {([["all", "All"], ["photo", "Photo posts"], ["video", "Videos"]] as const).map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={`${control} ${kind === value ? "!border-[var(--pine)] !bg-[var(--pine)] text-white" : ""}`}>{label}</button>
                  ))}
                  <button type="button" className="ml-auto text-sm underline" onClick={() => { setPicked([]); setKind("all"); }}>Clear filters</button>
                </div>
              </div>
            ) : null}

            {panel === "assist" ? (
              <div className="mt-3 rounded-xl border border-[var(--gold)] bg-[var(--paper)] p-3 text-sm">
                <p className="font-bold">AI assist is coming soon. This is a preview of how it could help.</p>
                <p className="mt-2">Suggested time: Thursday at 5:00 PM is open on your calendar.</p>
                <p className="mt-1">Draft caption: &quot;Almost the weekend. What should we feature on Saturday? #WeekendPlans #ShopLocal&quot;</p>
              </div>
            ) : null}

            {view === "week" ? (
              <>
                <div className="mt-3 hidden lg:block">
                  <div className="grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] border-b border-[var(--line)] pb-2">
                    <span />
                    {WEEK.map((date) => <p key={date} className="serif text-center text-sm">{dayName(date)} {date}</p>)}
                  </div>
                  <div className="grid grid-cols-[3rem_repeat(7,minmax(0,1fr))] pt-3">
                    <div aria-hidden="true">
                      {HOURS.map((hour) => (
                        <div key={hour} style={{ height: HOUR_HEIGHT }}>
                          <p className="relative -top-2 text-[11px] leading-4 text-[var(--muted)]">{clock(hour).replace(":00", "")}</p>
                        </div>
                      ))}
                    </div>
                    {WEEK.map((date) => (
                      <ol key={date} aria-label={`${dayName(date)} ${date}`} className="relative border-l border-[var(--line)]" style={{ height: HOURS.length * HOUR_HEIGHT, backgroundImage: `repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px ${HOUR_HEIGHT}px)` }}>
                        {on(date).map((post) => (
                          <li key={post.at} className="absolute inset-x-0.5" style={{ top: (post.at - FIRST_HOUR) * HOUR_HEIGHT, height: 180 }}>
                            <WeekCard post={post} />
                          </li>
                        ))}
                      </ol>
                    ))}
                  </div>
                </div>
                <ol className="mt-3 space-y-4 lg:hidden">
                  {WEEK.filter((date) => on(date).length).map((date) => (
                    <li key={date}>
                      <p className="serif mb-1 text-sm">{dayName(date)} {date}</p>
                      {list(date)}
                    </li>
                  ))}
                </ol>
              </>
            ) : null}

            {view === "day" ? <div className="mt-3 min-h-64">{list(day)}</div> : null}

            {view === "month" ? (
              <div className="mt-3">
                <div className="grid grid-cols-7 text-center text-xs font-bold">
                  {DAY_NAMES.map((name) => <span key={name} className="py-1">{name}</span>)}
                </div>
                <div className="grid grid-cols-7 gap-px border border-[var(--line)] bg-[var(--line)]">
                  {Array.from({ length: 35 }, (_, index) => index - 3).map((date) => (
                    <button
                      key={date}
                      type="button"
                      disabled={date < 4 || date > 10}
                      onClick={() => { setDay(date); setView("day"); }}
                      aria-label={date >= 1 ? `January ${date}, ${on(date).length} posts` : "Outside January"}
                      className="flex min-h-16 min-w-0 flex-col items-stretch justify-start gap-1 bg-white p-1 text-left sm:min-h-24"
                    >
                      <span className="text-xs text-[var(--muted)]">{date >= 1 ? date : ""}</span>
                      {on(date).map((post) => (
                        <span key={post.at} className="block min-w-0 rounded bg-[var(--paper)] p-1">
                          <Icons on={post.on} />
                          <span className="mt-0.5 hidden truncate text-[11px] sm:block">{post.text}</span>
                        </span>
                      ))}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-white/80">Example calendar. Try the views and filters.</figcaption>
    </figure>
  );
}
