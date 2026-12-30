"use client";

import { type PointerEvent, useState } from "react";

const WIDTH = 1000;
const HEIGHT = 240;

function day(value: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${value}T12:00:00Z`));
}

export function FollowerChart({ points }: { points: { date: string; total: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  if (points.length < 2) return null;
  const totals = points.map((point) => point.total);
  const step = Math.max(...totals) - Math.min(...totals) > 1000 ? 500 : 250;
  const low = Math.floor(Math.min(...totals) / step) * step;
  const high = Math.max(low + step, Math.ceil(Math.max(...totals) / step) * step);
  const ticks = Array.from({ length: (high - low) / step + 1 }, (_, index) => low + index * step);
  const x = (index: number) => (index / (points.length - 1)) * 100;
  const y = (total: number) => (1 - (total - low) / (high - low)) * 100;
  const line = points.map((point, index) => `${x(index) * (WIDTH / 100)},${y(point.total) * (HEIGHT / 100)}`).join(" ");
  const last = points.length - 1;
  const shown = active ?? last;
  const gained = totals[last] - totals[0];

  function onMove(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    setActive(Math.max(0, Math.min(last, Math.round(((event.clientX - box.left) / box.width) * last))));
  }

  return (
    <figure className="mt-6 rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
      <figcaption className="flex flex-wrap items-end justify-between gap-3">
        <span>
          <span className="block text-xs text-[var(--muted)]">Followers across all six accounts</span>
          <span className="serif block text-3xl">{points[shown].total.toLocaleString("en-US")}</span>
        </span>
        <span className="text-sm text-[var(--muted)]">
          {active === null ? `${gained >= 0 ? "Up" : "Down"} ${Math.abs(gained).toLocaleString("en-US")} since ${day(points[0].date)}` : day(points[shown].date)}
        </span>
      </figcaption>
      <div className="mt-6 flex gap-3" aria-hidden="true">
        <div className="relative h-56 w-12 shrink-0 text-right text-xs text-[var(--muted)]">
          {ticks.map((tick) => <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(tick)}%` }}>{tick.toLocaleString("en-US")}</span>)}
        </div>
        <div className="relative h-56 min-w-0 flex-1 touch-pan-y" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setActive(null)}>
          {ticks.map((tick) => <span key={tick} className="absolute inset-x-0 border-t border-[var(--line)]" style={{ top: `${y(tick)}%` }} />)}
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <polygon points={`0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`} fill="var(--pine)" opacity="0.1" />
            <polyline points={line} fill="none" stroke="var(--pine)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {active === null ? null : <span className="absolute inset-y-0 border-l border-[var(--muted)]" style={{ left: `${x(active)}%` }} />}
          <span className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--card)] bg-[var(--pine)]" style={{ left: `${x(shown)}%`, top: `${y(points[shown].total)}%` }} />
        </div>
      </div>
      <div className="mt-3 flex justify-between pl-15 text-xs text-[var(--muted)]" aria-hidden="true">
        <span>{day(points[0].date)}</span>
        <span>{day(points[Math.floor(last / 2)].date)}</span>
        <span>{day(points[last].date)}</span>
      </div>
      <table className="sr-only">
        <caption>Followers by day</caption>
        <thead><tr><th>Day</th><th>Followers</th></tr></thead>
        <tbody>{points.map((point) => <tr key={point.date}><td>{day(point.date)}</td><td>{point.total}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
