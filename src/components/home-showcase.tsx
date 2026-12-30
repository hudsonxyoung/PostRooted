"use client";

import { useEffect, useState } from "react";
import { PlatformMark } from "@/components/platform-marks";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";

const TABS = [
  {
    id: "analyze",
    label: "Analyze performance",
    blurb: "Reach, followers, and top posts for every account.",
  },
  {
    id: "plan",
    label: "Plan & schedule",
    blurb: "Queue the week once and approve posts before they go out.",
  },
  {
    id: "convert",
    label: "Track conversions",
    blurb: "Follow a click through to the order it became.",
  },
  {
    id: "email",
    label: "Email campaigns",
    blurb: "Write to people who opted in, then see who clicked.",
  },
  {
    id: "ashlyn",
    label: "Ask Ashlyn",
    blurb: "Quick answers about plans, posting, and links.",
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
      <div className="mt-10 hidden md:block" role="tabpanel" id="showcase-panel" aria-labelledby={`showcase-tab-${tab.id}`}>
        <ShowcaseVisual id={tab.id} clicks={clicks} conversions={conversions} reach={reach} />
      </div>
      <div className="mt-8 hidden grid-cols-5 gap-5 md:grid" role="tablist" aria-label="Product areas">
        {TABS.map((item, index) => {
          const selected = index === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`showcase-tab-${item.id}`}
              aria-selected={selected}
              aria-controls="showcase-panel"
              tabIndex={selected ? 0 : -1}
              className={`flex flex-col border-t-2 pt-4 text-left ${selected ? "border-[var(--pine)]" : "border-[var(--line)] hover:border-[var(--muted)]"}`}
              onClick={() => {
                setPaused(true);
                setActive(index);
              }}
              onKeyDown={(event) => {
                const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
                if (!step) return;
                event.preventDefault();
                const next = (index + step + TABS.length) % TABS.length;
                setPaused(true);
                setActive(next);
                document.getElementById(`showcase-tab-${TABS[next].id}`)?.focus();
              }}
            >
              <span className={`text-base font-semibold leading-6 ${selected ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}>{item.label}</span>
              <span className="mt-1.5 hidden text-sm leading-6 text-[var(--muted)] lg:block">{item.blurb}</span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="mt-6 text-sm text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
        aria-pressed={paused}
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? "Play showcase" : "Pause showcase"}
      </button>
      <div className="mt-6 border-b border-[var(--line)] md:hidden">
        {TABS.map((item, index) => {
          const open = index === active;
          return (
            <div key={item.id} className="border-t border-[var(--line)]">
              <button
                type="button"
                className="flex w-full items-center justify-between py-4 text-left"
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
                <div className="pb-5">
                  <p className="pb-4 text-sm leading-6 text-[var(--muted)]">{item.blurb}</p>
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

const WEEK: { day: string; posts: { time: string; photo: string; caption: string; platform: PlatformId; pending?: boolean }[] }[] = [
  { day: "Mon 4", posts: [
    { time: "8:10 AM", photo: "/samples/open-sign.jpg", caption: "Doors open at 7 all week", platform: "instagram" },
    { time: "12:40 PM", photo: "/samples/espresso.jpg", caption: "Two for one until 2", platform: "google" },
  ] },
  { day: "Tue 5", posts: [{ time: "9:00 AM", photo: "/samples/birthday-cake.jpg", caption: "Birthday cakes, made to order", platform: "tiktok" }] },
  { day: "Wed 6", posts: [
    { time: "7:45 AM", photo: "/samples/pasta.jpg", caption: "Fresh pasta, rolled today", platform: "facebook" },
    { time: "5:20 PM", photo: "/samples/wine.jpg", caption: "Wine tasting at 5", platform: "x" },
  ] },
  { day: "Thu 7", posts: [{ time: "10:00 AM", photo: "/samples/greenhouse.jpg", caption: "The greenhouse is open", platform: "instagram" }] },
  { day: "Fri 8", posts: [
    { time: "1:10 PM", photo: "/samples/tulips.jpg", caption: "Tulips are here", platform: "instagram", pending: true },
    { time: "4:00 PM", photo: "/samples/golden-retriever.jpg", caption: "Dog wash day is Saturday", platform: "facebook" },
  ] },
];

const REACH: [string, number][] = [["M", 420], ["T", 610], ["W", 980], ["T", 740], ["F", 860], ["S", 1240], ["S", 690]];

const FOLLOWERS: [PlatformId, string, string][] = [
  ["instagram", "4,820", "+126"],
  ["facebook", "3,140", "+48"],
  ["tiktok", "6,205", "+310"],
];

const SOURCES: [string, number][] = [["Instagram", 18], ["Bio page", 11], ["Email", 7], ["Facebook", 6]];

const APP_NAV = ["Calendar", "Media", "Analytics", "Conversions", "Links & bio", "Campaigns", "Reports"];

function Logo({ platform, className = "h-5 w-5" }: { platform: PlatformId; className?: string }) {
  return (
    <span role="img" aria-label={PLATFORM_META[platform].name} title={PLATFORM_META[platform].name}>
      <PlatformMark platform={platform} className={className} />
    </span>
  );
}

function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="w-full rounded-md bg-white p-4 text-sm shadow-[0_6px_20px_rgba(28,23,20,0.16)] md:max-w-[17rem]">
      {title ? <p className="mb-2.5 font-semibold">{title}</p> : null}
      {children}
    </div>
  );
}

/** Label and number rows inside a panel. */
function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-[var(--line)]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <dt className="text-[var(--muted)]">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SampleNote() {
  return <p className="mt-4 text-right text-xs text-[var(--ink)]/70 md:absolute md:bottom-3 md:right-4 md:mt-0">Sample data</p>;
}

/** A centre picture with panels that overlap its left and right edges. */
function Stage({ color, center, left, right }: { color: string; center: React.ReactNode; left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="relative rounded-lg p-4 md:h-[32rem] md:px-6 md:py-0" style={{ background: color }}>
      <div className="md:grid md:h-full md:grid-cols-[minmax(0,1fr)_17rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_23rem_minmax(0,1fr)]">
        <div className="h-72 overflow-hidden md:order-2 md:h-full">{center}</div>
        <div className="relative z-10 -mt-10 flex flex-col gap-3 px-3 md:order-1 md:-mr-14 md:mt-0 md:items-end md:justify-end md:px-0 md:pb-14">{left}</div>
        <div className="relative z-10 mt-3 flex flex-col gap-3 px-3 md:order-3 md:-ml-14 md:mt-0 md:px-0 md:pt-14">{right}</div>
      </div>
      <SampleNote />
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
  if (id === "analyze") {
    const most = Math.max(...REACH.map(([, value]) => value));
    return (
      <Stage
        color="#a9cdb6"
        center={<img src="/samples/iced-latte.jpg" alt="Iced latte on a wooden tray" className="h-full w-full object-cover" />}
        left={
          <Panel title="Iced lattes are back">
            <Rows rows={[["Impressions", "4,310"], ["Reach", "3,280"], ["Engagement", "412"]]} />
          </Panel>
        }
        right={
          <>
            <Panel title="Reach, last 30 days">
              <p className="text-3xl font-semibold">{reach}</p>
              <div className="mt-3 flex h-20 items-end gap-2" aria-hidden="true">
                {REACH.map(([day, value], index) => (
                  <span key={index} className="flex h-full flex-1 flex-col justify-end text-center text-[11px] text-[var(--muted)]">
                    <span className="mb-1 block rounded-t-sm bg-[var(--pine)]" style={{ height: `${(value / most) * 75}%` }} />
                    {day}
                  </span>
                ))}
              </div>
            </Panel>
            <Panel title="New followers this week">
              <ul className="space-y-2">
                {FOLLOWERS.map(([platform, followers, growth]) => (
                  <li key={platform} className="flex items-center gap-2.5">
                    <Logo platform={platform} />
                    <span className="flex-1 text-[var(--muted)]">{followers}</span>
                    <span className="font-semibold">{growth}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        }
      />
    );
  }
  if (id === "plan") {
    return (
      <div className="relative rounded-lg bg-[#e3c9a8] p-4 md:h-[32rem] md:px-10 md:pt-10">
        <div className="flex overflow-hidden rounded-md bg-white md:h-[26rem]">
          <div className="hidden w-36 shrink-0 bg-[var(--pine-dark)] py-4 text-[13px] text-white/80 lg:block" aria-hidden="true">
            <p className="serif px-4 text-base text-white">PostRooted</p>
            <ul className="mt-4">
              {APP_NAV.map((item) => (
                <li key={item} className={`border-l-[3px] px-4 py-1.5 ${item === "Calendar" ? "border-white bg-white/10 text-white" : "border-transparent"}`}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="border-b border-[var(--line)] px-4 py-3 font-semibold">January 4 to 8</p>
            <ul className="flex flex-1 divide-x divide-[var(--line)] overflow-x-auto md:overflow-hidden">
              {WEEK.map(({ day, posts }) => (
                <li key={day} className="w-36 shrink-0 p-2 md:w-auto md:min-w-0 md:flex-1">
                  <p className="text-xs font-semibold text-[var(--muted)]">{day}</p>
                  {posts.map((post) => (
                    <div key={post.time} className={`mt-2 overflow-hidden rounded-sm border bg-white ${post.pending ? "border-[var(--clay)]" : "border-[var(--line)]"}`}>
                      <div className="flex items-center justify-between px-2 py-1 text-[11px] text-[var(--muted)]">
                        {post.time}
                        <Logo platform={post.platform} className="h-4 w-4" />
                      </div>
                      <img src={post.photo} alt="" className="h-20 w-full object-cover" />
                      <p className="line-clamp-2 px-2 py-1.5 text-xs leading-4">{post.caption}</p>
                    </div>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative z-10 mt-3 md:absolute md:bottom-8 md:right-4 md:mt-0 md:w-60">
          <Panel title="Waiting for your OK">
            <p className="text-[var(--muted)]">Tulips are here. Fri 1:10 PM</p>
            <span className="mt-3 block rounded bg-[var(--pine)] py-2 text-center font-medium text-white">Approve</span>
          </Panel>
        </div>
        <SampleNote />
      </div>
    );
  }
  if (id === "convert") {
    const top = SOURCES[0][1];
    return (
      <Stage
        color="#e0b3a0"
        center={<img src="/samples/donuts.jpg" alt="Iced donuts with sprinkles" className="h-full w-full object-cover" />}
        left={
          <Panel title="From click to order">
            <Rows rows={[["Link clicks", clicks], ["Conversions", conversions], ["Order value", "$1,840"]]} />
          </Panel>
        }
        right={
          <Panel title="Where orders came from">
            <ul className="space-y-3">
              {SOURCES.map(([name, orders]) => (
                <li key={name}>
                  <span className="flex justify-between"><span>{name}</span><span className="font-semibold">{orders}</span></span>
                  <span className="mt-1 block h-2 rounded-r-sm bg-[var(--clay)]" style={{ width: `${(orders / top) * 100}%` }} aria-hidden="true" />
                </li>
              ))}
            </ul>
          </Panel>
        }
      />
    );
  }
  if (id === "email") {
    return (
      <Stage
        color="#e8d48f"
        center={
          <div className="h-full bg-white md:mt-10">
            <img src="/samples/cinnamon-rolls.jpg" alt="Tray of cinnamon rolls at the top of the email" className="h-28 w-full object-cover md:h-56" />
            <div className="px-6 py-4 md:py-6 md:pl-[4.75rem]">
              <p className="serif text-xl leading-tight md:text-2xl">Hi Sam, we’re open all week.</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Stop by from 7am to 4pm. The cinnamon rolls come out at nine.</p>
              <span className="mt-4 hidden rounded bg-[var(--pine)] px-4 py-2 text-sm font-medium text-white md:inline-block">Order ahead</span>
            </div>
          </div>
        }
        left={
          <Panel title="Results">
            <Rows rows={[["Delivered", "1,204"], ["Opened", "612"], ["Clicked", "148"]]} />
          </Panel>
        }
        right={
          <Panel title="Who gets it">
            <p className="leading-6 text-[var(--muted)]">1,204 contacts who opted in. Every email has an unsubscribe link.</p>
          </Panel>
        }
      />
    );
  }
  return (
    <Stage
      color="#b9c8d6"
      center={<img src="/samples/barbershop.jpg" alt="Barber pole on a brick wall" className="h-full w-full object-cover" />}
      left={
        <Panel title="How would this help my barbershop?">
          <p className="leading-6 text-[var(--muted)]">Schedule a post when a chair opens up, share your booking link, and email clients who opted in.</p>
        </Panel>
      }
      right={
        <>
          <Panel title="Which plan has the bio page?">
            <p className="leading-6 text-[var(--muted)]">Growth and Pro both include it.</p>
          </Panel>
          <Panel title="Can I get a refund?">
            <p className="leading-6 text-[var(--muted)]">The owner handles money questions personally, so I’ve passed yours along.</p>
          </Panel>
        </>
      }
    />
  );
}
