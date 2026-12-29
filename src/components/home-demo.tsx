// Static example content for the homepage. No business names, and each photo appears once.

const card = "rounded-2xl border border-[var(--line)] bg-[var(--card)] text-[var(--ink)]";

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
