import Link from "next/link";
import { hourLabel, POSTS_NEEDED, type BestTimes } from "@/lib/best-times";

export function bestTimesNote({ status, posts }: BestTimes): string {
  if (status === "ready") return `From how your last ${posts} posts did.`;
  if (status === "more-variety") return "Try posting at a few different times of day. Once two times have two posts each, we can compare them.";
  const left = POSTS_NEEDED - posts;
  return `${left} more ${left === 1 ? "post" : "posts"} with results and we can show when yours do best.`;
}

export function Stars({ count }: { count: number }) {
  return (
    <span className="text-[var(--gold)]" role="img" aria-label={`${count} out of 5 stars`}>
      {"★".repeat(count)}{"☆".repeat(5 - count)}
    </span>
  );
}

export function BestTimesPanel({ best }: { best: BestTimes }) {
  return (
    <section aria-labelledby="best-times" className="mb-5 rounded-lg border border-[var(--line)] bg-[var(--card)] p-4">
      <h2 id="best-times" className="font-semibold">Best times to post</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">{bestTimesNote(best)}</p>
      {best.times.length ? (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {best.times.map((time) => (
            <li key={time.hour}>
              <Link href={`/app/compose?hour=${time.hour}`} className="flex items-center gap-3 rounded-md border border-[var(--line)] bg-white px-3 py-2 hover:border-[var(--pine)]">
                <span className="font-medium">{hourLabel(time.hour)}</span>
                <Stars count={time.stars} />
                <span className="sr-only">Write a post for this time</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
