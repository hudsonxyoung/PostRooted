"use client";

import { useEffect, useState } from "react";

const TABS = [
  {
    id: "plan",
    label: "Plan & schedule",
    blurb: "Queue a week of posts once, then let the calendar send each one to the accounts you chose.",
  },
  {
    id: "analyze",
    label: "Analyze performance",
    blurb: "See each account’s reach, followers, and top post without leaving the same workspace.",
  },
  {
    id: "convert",
    label: "Track conversions",
    blurb: "Follow a click from a post or bio link through to a goal, then see which channel earned it.",
  },
  {
    id: "email",
    label: "Email campaigns",
    blurb: "Write a campaign for people who opted in, then read opens, clicks, and unsubscribes.",
  },
  {
    id: "ashlyn",
    label: "Ask Ashlyn",
    blurb: "Ask how a shop would use the calendar, links, or a campaign, and get a short answer.",
  },
] as const;

export function HomeShowcase({
  clicks,
  conversions,
  reach,
}: {
  clicks: string;
  conversions: string;
  reach: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      if (media.matches) setPaused(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % TABS.length), 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  const tab = TABS[active];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (!reduced) setPaused(false);
      }}
      onFocusCapture={() => setPaused(true)}
    >
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-sm"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? "Play showcase" : "Pause showcase"}
        </button>
      </div>
      <div className="mt-8 hidden flex-wrap gap-2 md:flex" role="tablist" aria-label="Product areas">
        {TABS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={index === active}
            onClick={() => {
              setPaused(true);
              setActive(index);
            }}
            className={`rounded-full px-4 py-2 text-sm ${index === active ? "bg-[var(--pine)] text-white" : "border border-[var(--line)] bg-white text-[var(--ink)]"}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="mt-5 hidden max-w-2xl text-base leading-7 text-[var(--muted)] md:block">{tab.blurb}</p>
      <div className="mt-8 hidden md:block">
        <ShowcaseVisual id={tab.id} clicks={clicks} conversions={conversions} reach={reach} />
      </div>
      <div className="mt-8 space-y-3 md:hidden">
        {TABS.map((item, index) => {
          const open = index === active;
          return (
            <div key={item.id} className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--card)]">
              <button
                type="button"
                className="flex w-full items-center justify-between px-4 py-4 text-left"
                aria-expanded={open}
                onClick={() => {
              setPaused(true);
              setActive(index);
            }}
              >
                <span className="font-medium">{item.label}</span>
                <span className="text-[var(--muted)]">{open ? "–" : "+"}</span>
              </button>
              {open ? (
                <div className="border-t border-[var(--line)] px-4 pb-4">
                  <p className="py-3 text-sm leading-6 text-[var(--muted)]">{item.blurb}</p>
                  <ShowcaseVisual id={item.id} clicks={clicks} conversions={conversions} reach={reach} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ShowcaseVisual({
  id,
  clicks,
  conversions,
  reach,
}: {
  id: (typeof TABS)[number]["id"];
  clicks: string;
  conversions: string;
  reach: string;
}) {
  if (id === "plan") {
    return (
      <div className="relative min-h-[22rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#d7eadc,#f3efe6)] p-4 sm:p-6">
        <img src="/samples/cafe.jpg" alt="Coffee bar example" className="absolute right-4 top-4 h-28 w-40 rounded-2xl object-cover shadow-lg sm:h-36 sm:w-52" />
        <video src="/samples/coffee-pour.mp4" muted playsInline autoPlay loop aria-label="Sample video of coffee pouring into a cup" className="absolute bottom-4 right-8 hidden h-28 w-40 rounded-2xl object-cover shadow-lg sm:block" />
        <p className="sr-only">Sample video: coffee pouring into a ceramic cup. No speech.</p>
        <div className="relative max-w-md rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg">
          <p className="text-xs text-[var(--muted)]">Week of Dec 28</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              ["/samples/coffee.jpg", "8:10 AM", "Maple latte"],
              ["/samples/pastry.jpg", "9:00 AM", "Cardamom bun"],
              ["/samples/bakery.jpg", "4:15 PM", "Holiday hours"],
            ].map(([photo, time, caption]) => (
              <article key={caption} className="overflow-hidden rounded-2xl border border-[var(--line)]">
                <img src={photo} alt={caption} className="h-16 w-full object-cover" />
                <p className="px-2 pt-2 text-[10px] text-[var(--muted)]">{time}</p>
                <p className="truncate px-2 pb-2 text-xs">{caption}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (id === "analyze") {
    return (
      <div className="relative min-h-[22rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#e7f0e4,#f3efe6)] p-4 sm:p-6">
        <img src="/samples/restaurant.jpg" alt="Restaurant example" className="absolute bottom-4 right-4 h-28 w-44 rounded-2xl object-cover shadow-lg" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Instagram", "4,820", "+126"],
            ["Facebook", "3,140", "+48"],
            ["TikTok", "6,205", "+310"],
          ].map(([name, followers, growth]) => (
            <div key={name} className="rounded-3xl border border-[var(--line)] bg-white p-4 shadow-sm">
              <p className="text-xs text-[var(--muted)]">{name}</p>
              <p className="serif mt-1 text-3xl">{followers}</p>
              <p className="text-xs text-[var(--pine)]">{growth} followers</p>
              <div className="mt-3 flex h-10 items-end gap-1">
                {[40, 55, 48, 70, 62, 84].map((height) => (
                  <span key={height} className="flex-1 rounded-t bg-[var(--pine)]/70" style={{ height: `${height}%` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="relative mt-4 max-w-sm rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg">
          <p className="text-xs text-[var(--muted)]">Top post · sample reach {reach}</p>
          <div className="mt-2 flex gap-3">
            <img src="/samples/coffee.jpg" alt="Maple latte top post" className="h-16 w-16 rounded-xl object-cover" />
            <div>
              <p className="text-sm">Maple latte is back</p>
              <p className="text-xs text-[var(--muted)]">Highest interactions this week</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (id === "convert") {
    return (
      <div className="relative min-h-[22rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#f3efe6,#d7eadc)] p-4 sm:p-6">
        <img src="/samples/boutique.jpg" alt="Boutique example" className="absolute right-5 top-5 h-28 w-40 rounded-2xl object-cover shadow-lg" />
        <div className="grid max-w-xl gap-3 sm:grid-cols-3">
          {[
            ["Tracked clicks", clicks],
            ["Conversions", conversions],
            ["Sample revenue", "$1,840"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-3xl bg-white p-4 shadow-sm">
              <p className="text-xs text-[var(--muted)]">{label}</p>
              <p className="serif mt-1 text-3xl">{value}</p>
            </div>
          ))}
        </div>
        <div className="relative mt-4 max-w-md rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg">
          <p className="text-sm font-medium">Attribution</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between"><span>Order ahead goal</span><span>42</span></li>
            <li className="flex justify-between"><span>Instagram</span><span>18</span></li>
            <li className="flex justify-between"><span>Bio page</span><span>11</span></li>
            <li className="flex justify-between"><span>Holiday email</span><span>7</span></li>
          </ul>
        </div>
      </div>
    );
  }
  if (id === "email") {
    return (
      <div className="relative min-h-[22rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#e7f0e4,#f7f1e4)] p-4 sm:p-6">
        <img src="/samples/pastry.jpg" alt="Pastry example" className="absolute bottom-4 right-4 h-28 w-40 rounded-2xl object-cover shadow-lg" />
        <div className="max-w-lg rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg">
          <p className="text-xs text-[var(--muted)]">Campaign composer</p>
          <p className="serif mt-2 text-2xl">Holiday hours</p>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Hi {"{{first_name}}"}, Harbor & Pine is open 7am to 4pm through the holiday week.</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["Delivered", "1,204"],
              ["Opens", "612"],
              ["Clicks", "148"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[var(--paper)] p-3">
                <p className="text-[10px] text-[var(--muted)]">{label}</p>
                <p className="serif text-xl">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative min-h-[22rem] overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#d7eadc,#f3efe6)] p-4 sm:p-6">
      <img src="/samples/salon.jpg" alt="Salon example" className="absolute right-4 top-4 h-28 w-40 rounded-2xl object-cover shadow-lg" />
      <img src="/samples/pets-cat.jpg" alt="Cat example" className="absolute bottom-4 right-10 h-24 w-32 rounded-2xl object-cover shadow-lg" />
      <div className="max-w-md rounded-3xl border border-[var(--line)] bg-white p-4 shadow-lg">
        <p className="text-sm font-medium">Ashlyn · PostRooted assistant</p>
        <p className="mt-3 rounded-2xl bg-[var(--paper)] px-3 py-2 text-sm">A salon can post open chairs, share a booking link, and email clients who opted in.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Write 3 caption ideas", "Change tone", "Suggest a photo"].map((item) => (
            <span key={item} className="rounded-full bg-[var(--paper)] px-3 py-1 text-xs">{item}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
