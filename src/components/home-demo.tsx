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
