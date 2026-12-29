import { FaFacebook, FaGoogle, FaInstagram, FaLinkedin, FaTiktok, FaXTwitter } from "react-icons/fa6";

// Static example content for the homepage. No business names, and each photo appears once.

const card = "rounded-2xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)]";

export function HeroVisual() {
  return (
    <figure className="relative mx-auto mt-12 max-w-4xl">
      <img src="/samples/restaurant.jpg" alt="A server carrying two plates to a table" className="h-64 w-full rounded-3xl object-cover sm:h-96" />
      <div className={`${card} absolute left-3 top-3 px-4 py-3 text-left shadow-xl sm:-left-6 sm:top-10`}>
        <p className="serif text-2xl">128</p>
        <p className="text-xs text-[var(--muted)]">link clicks this week</p>
      </div>
      <div className={`${card} absolute bottom-3 right-3 px-4 py-3 text-left shadow-xl sm:-right-6 sm:bottom-10`}>
        <p className="serif text-2xl">23</p>
        <p className="text-xs text-[var(--muted)]">orders and bookings</p>
      </div>
      <figcaption className="mt-3 text-xs text-white/80">Example figures.</figcaption>
    </figure>
  );
}

const PLATFORM_ICONS = {
  instagram: { name: "Instagram", Icon: FaInstagram, color: "#C13584" },
  facebook: { name: "Facebook", Icon: FaFacebook, color: "#1877F2" },
  tiktok: { name: "TikTok", Icon: FaTiktok, color: "#111111" },
  google: { name: "Google Business Profile", Icon: FaGoogle, color: "#4285F4" },
  linkedin: { name: "LinkedIn", Icon: FaLinkedin, color: "#0A66C2" },
  x: { name: "X", Icon: FaXTwitter, color: "#111111" },
};

type Post = { at: number; text: string; on: (keyof typeof PLATFORM_ICONS)[]; photo?: string };

// "at" is the time of day in hours on a 24-hour clock (13.5 is 1:30 PM).
const WEEK: { day: string; posts: Post[] }[] = [
  { day: "Mon", posts: [
    { at: 9, text: "Fresh start to the week.", on: ["instagram", "facebook"], photo: "coffee" },
    { at: 13.5, text: "Now booking for January.", on: ["linkedin"] },
  ] },
  { day: "Tue", posts: [
    { at: 8, text: "Good morning, we're open.", on: ["google"] },
    { at: 11.5, text: "New arrivals are on the shelves.", on: ["instagram", "tiktok"], photo: "boutique" },
    { at: 16, text: "Quick tip from the team.", on: ["x"] },
  ] },
  { day: "Wed", posts: [
    { at: 8.5, text: "Today's special, while it lasts.", on: ["facebook", "google"], photo: "pastry" },
    { at: 14, text: "Meet the people behind the counter.", on: ["instagram"] },
  ] },
  { day: "Thu", posts: [
    { at: 10, text: "We're hiring part-time help.", on: ["linkedin", "facebook"] },
    { at: 14.5, text: "A look at what we're working on.", on: ["tiktok"], photo: "garden" },
  ] },
  { day: "Fri", posts: [
    { at: 9, text: "Weekend plans start here.", on: ["x", "facebook"] },
    { at: 12.25, text: "A few spots left this afternoon.", on: ["instagram", "x"], photo: "salon" },
    { at: 17, text: "Open late tonight.", on: ["google"] },
  ] },
  { day: "Sat", posts: [
    { at: 10, text: "Weekend favorites are ready.", on: ["instagram", "facebook"], photo: "bakery" },
    { at: 15, text: "Behind the scenes.", on: ["tiktok"] },
  ] },
  { day: "Sun", posts: [
    { at: 11, text: "Thanks for a great week.", on: ["facebook"] },
    { at: 15.5, text: "Holiday hours for the week ahead.", on: ["google", "instagram"], photo: "cafe" },
  ] },
];

const FIRST_HOUR = 8;
const HOUR_HEIGHT = 64;
const HOURS = Array.from({ length: 11 }, (_, index) => FIRST_HOUR + index);

function clock(at: number) {
  const hour = Math.floor(at);
  const minutes = String(Math.round((at - hour) * 60)).padStart(2, "0");
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

function PostCard({ post }: { post: Post }) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-l-4 border-[var(--line)] border-l-[var(--pine)] bg-white p-1.5">
      <p className="text-[11px] font-bold text-[var(--pine)]">{clock(post.at)}</p>
      {post.photo ? <img src={`/samples/${post.photo}.jpg`} alt="" loading="lazy" className="my-1 h-14 w-full shrink-0 rounded object-cover" /> : null}
      <p className="line-clamp-2 text-xs leading-4">{post.text}</p>
      <ul className="mt-auto flex gap-1.5 pt-1" aria-label="Posting to">
        {post.on.map((id) => {
          const { name, Icon, color } = PLATFORM_ICONS[id];
          return (
            <li key={id} title={name}>
              <Icon aria-label={name} role="img" className="h-3.5 w-3.5" style={{ color }} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function WeekCalendar() {
  return (
    <figure className={`${card} mt-10 p-4 shadow-xl sm:p-5`}>
      <p className="serif text-xl">This week</p>

      {/* Wide screens: a time grid. */}
      <div className="mt-4 hidden lg:block">
        <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] border-b border-[var(--line)] pb-2">
          <span />
          {WEEK.map(({ day }) => <p key={day} className="serif text-center text-sm">{day}</p>)}
        </div>
        <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] pt-3">
          <div aria-hidden="true">
            {HOURS.map((hour) => (
              <div key={hour} style={{ height: HOUR_HEIGHT }}>
                <p className="relative -top-2 text-[11px] leading-4 text-[var(--muted)]">{clock(hour).replace(":00", "")}</p>
              </div>
            ))}
          </div>
          {WEEK.map(({ day, posts }) => (
            <ol
              key={day}
              aria-label={day}
              className="relative border-l border-[var(--line)]"
              style={{ height: HOURS.length * HOUR_HEIGHT, backgroundImage: `repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px ${HOUR_HEIGHT}px)` }}
            >
              {posts.map((post) => (
                <li key={post.at} className="absolute inset-x-1" style={{ top: (post.at - FIRST_HOUR) * HOUR_HEIGHT, height: post.photo ? 150 : 80 }}>
                  <PostCard post={post} />
                </li>
              ))}
            </ol>
          ))}
        </div>
      </div>

      {/* Phones and tablets: a day-by-day list. */}
      <ol className="mt-4 space-y-4 lg:hidden">
        {WEEK.map(({ day, posts }) => (
          <li key={day} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
            <p className="serif pt-1 text-sm">{day}</p>
            <ol className="space-y-2">
              {posts.map((post) => <li key={post.at}><PostCard post={post} /></li>)}
            </ol>
          </li>
        ))}
      </ol>
      <figcaption className="mt-3 text-xs text-[var(--muted)]">Example week.</figcaption>
    </figure>
  );
}

export function LinksExample() {
  return (
    <div className={`${card} p-5`}>
      <p className="serif text-xl">Your links</p>
      <ul className="mt-3 divide-y divide-[var(--line)] text-sm">
        {[["Order online", 64, 12], ["Book a visit", 41, 8], ["See what's new", 23, 3]].map(([label, clicks, sales]) => (
          <li key={label} className="flex flex-wrap justify-between gap-2 py-3">
            <span className="font-bold">{label}</span>
            <span className="text-[var(--muted)]">{clicks} clicks, {sales} sales</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[var(--muted)]">Example figures.</p>
    </div>
  );
}

export function ResultsExample() {
  return (
    <div className={`${card} p-5`}>
      <p className="serif text-xl">Top posts this week</p>
      <ul className="mt-4 space-y-4 text-sm">
        {[["Weekend favorites", 412], ["New arrivals", 305], ["Holiday hours", 188]].map(([label, count]) => (
          <li key={label}>
            <div className="flex justify-between"><span>{label}</span><span className="text-[var(--muted)]">{count} interactions</span></div>
            <div className="mt-1 h-2 rounded-full bg-[var(--paper-2)]">
              <div className="h-2 rounded-full bg-[var(--pine)]" style={{ width: `${(Number(count) / 412) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-[var(--muted)]">Example figures.</p>
    </div>
  );
}
