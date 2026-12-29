import { DemoButton } from "@/components/marketing-header";
import { LiquidHeart } from "@/components/motion";
import { PlatformMark } from "@/components/platform-marks";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

const NAV = ["Overview", "Calendar", "Compose", "Media", "Analytics", "Conversions", "Links & bio", "Reports"];

type Post = { time: string; platforms: PlatformId[]; caption: string; photo: string; likes: string };

const DAYS: { label: string; highlight?: boolean; posts: Post[] }[] = [
  {
    label: "Mon 28",
    posts: [
      { time: "8:10 AM", platforms: ["instagram", "facebook"], caption: "Maple latte is back 🍁 #latte #coffeetime", photo: "/samples/coffee.jpg", likes: "128" },
      { time: "12:40 PM", platforms: ["facebook", "google"], caption: "Holiday hours are here. We are open 7am to 4pm all week, and closed on New Year’s Day so the whole team can sleep in for once.", photo: "/samples/cafe.jpg", likes: "64" },
    ],
  },
  {
    label: "Tue 29",
    posts: [
      { time: "9:00 AM", platforms: ["tiktok", "instagram"], caption: "Wait for the cardamom bun pull #bakerytok", photo: "/samples/pastry.jpg", likes: "210" },
      { time: "4:15 PM", platforms: ["google"], caption: "Open until 4 today", photo: "/samples/bakery.jpg", likes: "31" },
    ],
  },
  {
    label: "Wed 30",
    highlight: true,
    posts: [
      { time: "7:45 AM", platforms: ["instagram", "tiktok"], caption: "First pour of the day ☕ #latteart #harborandpine", photo: "/samples/coffee.jpg", likes: "186" },
      { time: "11:30 AM", platforms: ["linkedin", "facebook"], caption: "We’re hiring a weekend barista. No experience needed, just an early alarm, a good playlist, and a real love of talking to neighbors.", photo: "/samples/cafe.jpg", likes: "42" },
      { time: "5:20 PM", platforms: ["x"], caption: "New year blend tasting at 5 #freshroast", photo: "/samples/restaurant.jpg", likes: "57" },
    ],
  },
  {
    label: "Thu 31",
    posts: [
      { time: "10:00 AM", platforms: ["instagram"], caption: "A chair just opened at 2pm #salonlife", photo: "/samples/salon.jpg", likes: "93" },
      { time: "3:00 PM", platforms: ["facebook", "instagram"], caption: "Puppy adoption day is this Saturday! Come meet Biscuit, Olive, and the rest of the litter on our patio from 10 until everyone has a home.", photo: "/samples/pets-puppies.jpg", likes: "144" },
    ],
  },
  {
    label: "Fri 1",
    posts: [
      { time: "8:30 AM", platforms: ["tiktok", "x"], caption: "Garden starts are in 🌱 #growyourown", photo: "/samples/garden.jpg", likes: "77" },
      { time: "1:10 PM", platforms: ["instagram", "facebook"], caption: "New window, new drop. Linen shirts, hand-dyed scarves, and a few one-off pieces we could only get one of, so come by early.", photo: "/samples/boutique.jpg", likes: "119" },
    ],
  },
  {
    label: "Sat 2",
    posts: [
      { time: "9:20 AM", platforms: ["instagram", "tiktok"], caption: "Cat cafe morning 🐾 #caturday #catcafe", photo: "/samples/pets-cat.jpg", likes: "201" },
      { time: "6:00 PM", platforms: ["facebook"], caption: "Dinner for two tonight #datenight", photo: "/samples/restaurant.jpg", likes: "88" },
    ],
  },
  {
    label: "Sun 3",
    posts: [
      { time: "10:15 AM", platforms: ["google", "instagram"], caption: "Sunday pastry case is full #sundaybakes", photo: "/samples/bakery.jpg", likes: "46" },
      { time: "2:00 PM", platforms: ["linkedin"], caption: "A quiet week ahead, so here is what we learned from our busiest December yet and the three things we plan to change before spring.", photo: "/samples/garden.jpg", likes: "22" },
    ],
  },
];

function Caption({ text }: { text: string }) {
  return (
    <p className="line-clamp-3 break-words text-[11px] leading-[1.45] text-[var(--ink)]">
      {text.split(/(#\w+)/).map((part, index) =>
        part.startsWith("#") ? <span key={index} className="font-medium text-[var(--pine)]">{part}</span> : part,
      )}
    </p>
  );
}

export function HeroCalendar() {
  return (
    <div className="relative mt-10">
      <div className="overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#d7eadc_0%,#f3efe6_48%,#e7f0e4_100%)] p-3 shadow-[0_24px_60px_rgba(28,23,20,0.08)] sm:p-6 lg:p-8">
        <div className="relative overflow-hidden rounded-[1.5rem] border border-white/70 bg-[var(--card)] shadow-[0_16px_40px_rgba(28,23,20,0.10)]">
          <div className="flex min-h-[34rem]">
            <aside className="hidden w-44 shrink-0 border-r border-[var(--line)] bg-[#fffdf9] px-3 py-4 lg:block">
              <div className="flex items-center gap-2 px-1">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--pine)] text-xs text-white">P</span>
                <span className="serif text-base">PostRooted</span>
              </div>
              <p className="mt-4 px-1 text-xs font-medium">Harbor & Pine Coffee</p>
              <p className="px-1 text-[11px] text-[var(--muted)]">Maya Chen</p>
              <nav className="mt-4 space-y-1">
                {NAV.map((item) => (
                  <div
                    key={item}
                    className={`rounded-md px-3 py-1.5 text-xs ${item === "Calendar" ? "bg-[var(--pine)] text-white" : "text-[var(--muted)]"}`}
                  >
                    {item}
                  </div>
                ))}
              </nav>
            </aside>
            <div className="min-w-0 flex-1 p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="serif text-xl sm:text-2xl">Week of Dec 28</p>
                  <p className="text-[11px] text-[var(--muted)]">Times shown in America/New_York</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="rounded-md border border-[var(--line)] bg-white px-2.5 py-1">‹</span>
                  <span className="rounded-md bg-[var(--pine)] px-3 py-1 text-white">Today</span>
                  <span className="rounded-md border border-[var(--line)] bg-white px-2.5 py-1">›</span>
                  <span className="rounded-md border border-[var(--line)] bg-white px-3 py-1">Filter</span>
                  <span className="rounded-md border border-[var(--line)] bg-white px-3 py-1">Week</span>
                </div>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-7 lg:overflow-visible">
                {DAYS.map((day) => (
                  <div
                    key={day.label}
                    className={`min-w-[9.5rem] rounded-2xl p-2 lg:min-w-0 ${day.highlight ? "bg-[#e5f2ea] ring-1 ring-[var(--pine)]" : "bg-[var(--paper)]"}`}
                  >
                    <p className={`px-1 text-[11px] font-medium ${day.highlight ? "text-[var(--pine)]" : "text-[var(--muted)]"}`}>{day.label}</p>
                    <div className="mt-2 space-y-2">
                      {day.posts.map((post) => (
                        <article key={`${day.label}-${post.time}`} className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
                          <img src={post.photo} alt="" className="h-14 w-full object-cover" />
                          <div className="space-y-1.5 p-2">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] text-[var(--muted)]">{post.time}</span>
                              <span className="flex items-center gap-0.5">
                                {post.platforms.map((platform) => (
                                  <span key={platform} role="img" aria-label={PLATFORM_META[platform].name} title={PLATFORM_META[platform].name}>
                                    <PlatformMark platform={platform} className="h-4 w-4" />
                                  </span>
                                ))}
                              </span>
                            </div>
                            <Caption text={post.caption} />
                            <LiquidHeart count={post.likes} />
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-8 left-4 hidden w-48 rounded-2xl border border-[var(--line)] bg-white p-3 shadow-lg lg:block">
            <p className="text-xs font-medium">Best times to post</p>
            <ul className="mt-2 space-y-1.5 text-[11px]">
              <li className="flex justify-between"><span>8:10 AM</span><span className="text-[var(--gold)]">★★★★★</span></li>
              <li className="flex justify-between"><span>12:30 PM</span><span className="text-[var(--gold)]">★★★★☆</span></li>
              <li className="flex justify-between"><span>5:45 PM</span><span className="text-[var(--gold)]">★★★★☆</span></li>
            </ul>
          </div>
          <div className="pointer-events-none absolute bottom-3 right-3 hidden w-48 rounded-2xl border border-[var(--line)] bg-white p-3 shadow-lg lg:block">
            <p className="text-xs font-medium">Ashlyn suggestions</p>
            <div className="mt-2 space-y-1.5">
              <p className="rounded-md bg-[var(--paper)] px-3 py-1.5 text-[11px]">Write 3 caption ideas</p>
              <p className="rounded-md bg-[var(--paper)] px-3 py-1.5 text-[11px]">Change tone</p>
              <p className="rounded-md bg-[var(--paper)] px-3 py-1.5 text-[11px]">Suggest a photo</p>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-4 right-4 sm:right-8">
        <DemoButton size="hero" />
      </div>
    </div>
  );
}
