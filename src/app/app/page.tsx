import Link from "next/link";
import { SkeletonHandoff } from "@/components/motion";
import { PlatformMark } from "@/components/platform-marks";
import { Card, Stat } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { loadOverview, type Attention, type PeriodTotals } from "@/lib/overview";
import { percentChange, type SetupStep } from "@/lib/overview-rules";
import { isPlatform, PLATFORM_META } from "@/lib/platforms";
import { formatNumber, formatPct, formatWhen } from "@/lib/queries";

export default async function OverviewPage() {
  const ctx = await requireBusiness();
  const { now, before, attention, steps, upcoming, top, accounts } = await loadOverview(ctx);
  const zone = ctx.business.timezone;
  const change = (key: keyof PeriodTotals) => changeText(now[key], before?.[key]);

  return (
    <SkeletonHandoff>
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="serif text-4xl">Overview</h1>
          <p className="mt-1 text-[var(--muted)]">Last 30 days across every connected account.</p>
        </div>
        <Link href="/app/compose" className="rounded-lg bg-[var(--pine)] px-4 py-2 text-sm text-white">New post</Link>
      </div>

      {steps.length ? <Setup steps={steps} /> : null}
      {attention.length ? <NeedsAttention items={attention} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Times seen" value={formatNumber(now.impressions)} hint={change("impressions")} />
        <Stat label="Likes, comments, shares and saves" value={formatNumber(now.interactions)} hint={change("interactions")} />
        <Stat label="Link clicks" value={formatNumber(now.clicks)} hint={change("clicks")} />
        <Stat
          label="Conversions"
          value={formatNumber(now.conversions)}
          hint={change("conversions") ?? (now.clicks ? `${formatPct(now.conversions / now.clicks)} of clicks` : undefined)}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <Heading title="Coming up" href="/app/calendar" link="Calendar" />
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {upcoming.length === 0 ? (
              <li className="text-sm text-[var(--muted)]">Nothing is scheduled. <Link href="/app/compose" className="text-[var(--pine)] underline">Write a post</Link></li>
            ) : null}
            {upcoming.map((post) => (
              <li key={post.id} className="py-3 first:pt-0">
                <p className="line-clamp-2 text-sm">{post.caption}</p>
                <div className="mt-1 flex items-center justify-between gap-3 text-xs text-[var(--muted)]">
                  <span>{formatWhen(post.scheduled_at, zone)}</span>
                  <span className="flex gap-1">
                    {post.platforms.split(",").filter(isPlatform).map((platform, index) => (
                      <span key={`${platform}-${index}`} role="img" aria-label={PLATFORM_META[platform].name} title={PLATFORM_META[platform].name}>
                        <PlatformMark platform={platform} className="h-5 w-5" />
                      </span>
                    ))}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <Heading title="Best posts" href="/app/analytics" link="Analytics" />
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {top.length === 0 ? <li className="text-sm text-[var(--muted)]">Your most popular posts from the last 30 days will show here.</li> : null}
            {top.map((post) => (
              <li key={post.id} className="flex gap-3 py-3 first:pt-0">
                {post.media_id && post.media_kind === "image" ? (
                  <img src={`/api/media/${post.media_id}`} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                ) : null}
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm">{post.caption}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {formatNumber(post.interactions)} interactions · seen {formatNumber(post.impressions)} times · {formatWhen(post.published_at, zone)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <Heading title="Accounts" href="/app/accounts" link="Manage" />
        <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {accounts.length === 0 ? (
            <li className="text-sm text-[var(--muted)]">No accounts yet. <Link href="/app/accounts" className="text-[var(--pine)] underline">Connect one</Link></li>
          ) : null}
          {accounts.map((account) => {
            const gained = account.earlier == null ? 0 : account.followers - account.earlier;
            return (
              <li key={account.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <PlatformMark platform={account.platform} className="h-6 w-6 shrink-0" />
                  <span className="truncate"><span className="sr-only">{PLATFORM_META[account.platform].name} </span>@{account.handle}</span>
                </span>
                <span className="shrink-0 text-[var(--muted)]">
                  {formatNumber(account.followers)} followers{gained ? ` (${gained > 0 ? "+" : ""}${formatNumber(gained)})` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
    </SkeletonHandoff>
  );
}

function changeText(current: number, previous: number | undefined): string | undefined {
  const change = previous === undefined ? null : percentChange(current, previous);
  if (change === null) return undefined;
  if (change === 0) return "Same as the 30 days before";
  return `${change > 0 ? "Up" : "Down"} ${formatNumber(Math.abs(change))}% from the 30 days before`;
}

function Heading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="serif text-2xl">{title}</h2>
      <Link href={href} className="text-sm text-[var(--pine)] underline">{link}</Link>
    </div>
  );
}

function Setup({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="serif text-2xl">Get set up</h2>
        <p className="text-sm text-[var(--muted)]">{done} of {steps.length} done</p>
      </div>
      <ol className="mt-4 divide-y divide-[var(--line)]">
        {steps.map((step, index) => (
          <li key={step.id} className="flex flex-wrap items-center gap-3 py-3">
            <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm ${step.done ? "bg-[var(--pine)] text-white" : "border border-[var(--line)] text-[var(--muted)]"}`}>
              {step.done ? "✓" : index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${step.done ? "text-[var(--muted)]" : ""}`}>{step.title}{step.done ? <span className="sr-only"> (done)</span> : null}</p>
              {step.done ? null : <p className="text-sm text-[var(--muted)]">{step.detail}</p>}
            </div>
            {step.done ? null : (
              <Link href={step.href} className={`rounded-lg px-3 py-1.5 text-sm ${step === next ? "bg-[var(--pine)] text-white" : "border border-[var(--line)] bg-white"}`}>{step.action}</Link>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}

function NeedsAttention({ items }: { items: Attention[] }) {
  return (
    <section aria-labelledby="needs-attention" className="rounded-3xl border border-[var(--clay)] bg-[var(--card)] p-5">
      <h2 id="needs-attention" className="serif text-2xl">Needs your attention</h2>
      <ul className="mt-3 divide-y divide-[var(--line)]">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-60">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="line-clamp-2 text-sm text-[var(--muted)]">{item.detail}</p>
            </div>
            <Link href={item.href} className="rounded-lg border border-[var(--line)] bg-white px-3 py-1.5 text-sm">{item.action}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
