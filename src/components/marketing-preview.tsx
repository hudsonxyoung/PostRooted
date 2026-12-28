import { formatNumber, formatWhen } from "@/lib/queries";
import { PLATFORM_META, type PlatformId } from "@/lib/platforms";
import type { loadMarketingSample } from "@/lib/marketing";

type Sample = Awaited<ReturnType<typeof loadMarketingSample>>;

export function ProductPreview({ sample }: { sample: Sample }) {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[var(--card)] shadow-[0_20px_50px_rgba(28,23,20,0.08)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3 text-sm">
        <span className="font-medium">Harbor & Pine Coffee</span>
        <span className="text-[var(--muted)]">Sample workspace</span>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        {[
          ["Impressions", formatNumber(sample.totals.impressions)],
          ["Interactions", formatNumber(sample.totals.interactions)],
          ["Link clicks", formatNumber(sample.pipe.clicks)],
          ["Conversions", formatNumber(sample.pipe.conversions)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-[var(--paper)] p-4">
            <p className="text-xs text-[var(--muted)]">{label}</p>
            <p className="serif mt-1 text-2xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--line)] px-5 py-4">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Queue</p>
        <ul className="mt-3 space-y-2">
          {sample.queue.slice(0, 3).map((post) => (
            <li key={post.caption} className="text-sm">
              <p className="truncate">{post.caption}</p>
              <p className="text-xs text-[var(--muted)]">{formatWhen(post.scheduled_at)} · {post.platforms.split(",").filter(Boolean).map((platform) => PLATFORM_META[platform as PlatformId]?.short ?? platform).join(" · ")}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function CalendarPreview({ sample }: { sample: Sample }) {
  return (
    <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Harbor & Pine queue</p>
      <ul className="mt-4 space-y-3">
        {sample.queue.map((post) => (
          <li key={post.caption} className="rounded-2xl bg-[var(--paper)] p-3">
            <p className="text-sm">{post.caption}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {formatWhen(post.scheduled_at)} · {post.platforms.split(",").filter(Boolean).map((platform) => PLATFORM_META[platform as PlatformId]?.name ?? platform).join(", ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnalyticsPreview({ sample }: { sample: Sample }) {
  return (
    <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Last 30 days</p>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div><p className="serif text-2xl">{formatNumber(sample.pipe.impressions)}</p><p className="text-xs text-[var(--muted)]">Impressions</p></div>
        <div><p className="serif text-2xl">{formatNumber(sample.pipe.clicks)}</p><p className="text-xs text-[var(--muted)]">Clicks</p></div>
        <div><p className="serif text-2xl">{formatNumber(sample.pipe.conversions)}</p><p className="text-xs text-[var(--muted)]">Conversions</p></div>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {sample.accounts.map((account) => (
          <li key={account.platform} className="flex justify-between">
            <span>{PLATFORM_META[account.platform].name}</span>
            <span>{formatNumber(account.followers)} followers</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LinksPreview({ sample }: { sample: Sample }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5 text-center">
        <p className="serif text-2xl">{sample.bio?.headline ?? "Harbor & Pine Coffee"}</p>
        <p className="mt-2 text-sm text-[var(--muted)]">{sample.bio?.bio}</p>
        <div className="mt-4 space-y-2">
          {sample.bioLinks.map((link) => (
            <p key={link.label} className="rounded-full bg-[var(--pine)] px-3 py-2 text-sm text-white">{link.label}</p>
          ))}
        </div>
      </div>
      <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">Tracked links</p>
        <ul className="mt-4 space-y-3 text-sm">
          {sample.links.map((link) => (
            <li key={link.code} className="flex justify-between gap-3">
              <span>{link.label}</span>
              <span className="text-[var(--muted)]">{link.clicks} clicks · {link.conversions} conversions</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ReportsPreview({ sample }: { sample: Sample }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="serif text-2xl">Weekly report</p>
        <div className="flex gap-2 text-xs">
          <span className="rounded-full border border-[var(--line)] px-3 py-1">CSV</span>
          <span className="rounded-full bg-[var(--pine)] px-3 py-1 text-white">PDF</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {sample.topPosts.map((post) => (
          <li key={post.caption} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">{post.caption}</span>
            <span className="shrink-0 text-[var(--muted)]">{formatNumber(post.interactions)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TeamPreview() {
  return (
    <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--card)] p-5">
      <p className="serif text-2xl">Harbor & Pine team</p>
      <ul className="mt-4 space-y-3 text-sm">
        <li className="flex justify-between"><span>Sample workspace</span><span className="text-[var(--muted)]">Read-only demo</span></li>
        <li className="flex justify-between"><span>Owner</span><span className="text-[var(--muted)]">Plans, invites, accounts</span></li>
        <li className="flex justify-between"><span>Member</span><span className="text-[var(--muted)]">Sees only this business</span></li>
      </ul>
    </div>
  );
}
