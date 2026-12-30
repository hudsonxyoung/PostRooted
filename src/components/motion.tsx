"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Magnetic({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  function move(event: React.PointerEvent<HTMLSpanElement>) {
    if (event.pointerType !== "mouse" || reducedMotion() || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    ref.current.style.transform = `translate(${x * 0.18}px, ${y * 0.18}px)`;
    const label = ref.current.querySelector<HTMLElement>("[data-magnetic-label]");
    if (label) label.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
  }

  function reset() {
    if (!ref.current) return;
    ref.current.style.transform = "";
    const label = ref.current.querySelector<HTMLElement>("[data-magnetic-label]");
    if (label) label.style.transform = "";
  }

  return (
    <span ref={ref} className={`magnetic inline-flex ${className}`} onPointerMove={move} onPointerLeave={reset}>
      <span data-magnetic-label className="inline-flex">{children}</span>
    </span>
  );
}

export function TabPill({
  items,
  value,
  onChange,
  label,
}: {
  items: { id: string; label: string; href?: string }[];
  value: string;
  onChange?: (id: string) => void;
  label: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ left: 0, top: 0, width: 0, height: 0 });

  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    // Measures again when the buttons wrap onto another line.
    const place = () => {
      const active = root.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (active) setPill({ left: active.offsetLeft, top: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(root);
    return () => observer.disconnect();
  }, [value, items]);

  return (
    <div ref={listRef} className="tab-pill relative inline-flex flex-wrap gap-1 rounded-lg border border-[var(--line)] bg-white p-1" role="tablist" aria-label={label}>
      <span
        aria-hidden="true"
        className="tab-pill-glide pointer-events-none absolute rounded-md"
        style={pill}
      />
      {items.map((item) => {
        const selected = item.id === value;
        const className = `relative z-10 rounded-md px-3 py-1.5 text-sm ${selected ? "text-white" : "text-[var(--ink)]"}`;
        if (item.href) {
          return (
            <Link key={item.id} href={item.href} data-tab={item.id} role="tab" aria-selected={selected} className={className}>
              {item.label}
            </Link>
          );
        }
        return (
          <button
            key={item.id}
            type="button"
            data-tab={item.id}
            role="tab"
            aria-selected={selected}
            className={className}
            onClick={() => onChange?.(item.id)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/** Uncovers the content from left to right. A new playKey plays it again without resetting the content. */
export function SkeletonHandoff({ children, playKey }: { children: React.ReactNode; playKey?: string }) {
  return (
    <div className="relative">
      <div key={playKey} className="skeleton-handoff is-revealing" aria-hidden="true">
        <div className="h-10 w-48 rounded-lg bg-[var(--paper-2)]" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="h-28 rounded-3xl bg-[var(--paper-2)]" />
          <div className="h-28 rounded-3xl bg-[var(--paper-2)]" />
        </div>
      </div>
      <div>{children}</div>
    </div>
  );
}

export function ProgressButton({
  children,
  busyLabel = "Working",
  onAction,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  busyLabel?: string;
  onAction?: () => Promise<boolean>;
  className?: string;
  type?: "button" | "submit";
}) {
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");

  async function run(form?: HTMLFormElement | null) {
    if (phase !== "idle") return;
    setPhase("busy");
    let ok = true;
    if (onAction) ok = await onAction();
    else if (form) form.requestSubmit();
    setPhase(ok ? "done" : "idle");
    if (ok) window.setTimeout(() => setPhase("idle"), 1400);
  }

  return (
    <button
      type={type}
      onClick={(event) => {
        if (type === "submit") {
          event.preventDefault();
          void run(event.currentTarget.form);
          return;
        }
        void run();
      }}
      className={`progress-button ${phase !== "idle" ? "is-busy" : ""} ${phase === "done" ? "is-done" : ""} ${className}`}
      aria-live="polite"
    >
      {phase === "done" ? "✓" : phase === "busy" ? busyLabel : children}
    </button>
  );
}

export function OriginMenu({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("top left");
  const buttonRef = useRef<HTMLButtonElement>(null);

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    setOrigin(`${Math.round(x)}px ${Math.round(y)}px`);
    setOpen((value) => !value);
  }

  return (
    <div className="relative inline-block">
      <button ref={buttonRef} type="button" aria-expanded={open} aria-haspopup="menu" onClick={toggle} className="rounded-lg border border-[var(--line)] bg-white px-4 py-2 text-sm">
        {label}
      </button>
      {open ? (
        <div role="menu" className="origin-menu absolute left-0 z-20 mt-2 min-w-40 rounded-2xl border border-[var(--line)] bg-white p-2 shadow-lg" style={{ transformOrigin: origin }}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function HoldConfirm({
  label,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
}) {
  const [progress, setProgress] = useState(0);
  const [dialog, setDialog] = useState(false);
  const frame = useRef<number | null>(null);
  const started = useRef(0);
  const holding = useRef(false);

  function stop(complete: boolean) {
    holding.current = false;
    if (frame.current) cancelAnimationFrame(frame.current);
    if (complete) {
      setProgress(1);
      void Promise.resolve(onConfirm()).finally(() => setProgress(0));
      return;
    }
    const drain = () => {
      setProgress((value) => {
        if (value <= 0.02) return 0;
        frame.current = requestAnimationFrame(drain);
        return value - 0.08;
      });
    };
    frame.current = requestAnimationFrame(drain);
  }

  function start() {
    if (reducedMotion()) {
      setDialog(true);
      return;
    }
    holding.current = true;
    started.current = performance.now();
    const tick = (now: number) => {
      if (!holding.current) return;
      const next = Math.min(1, (now - started.current) / 900);
      setProgress(next);
      if (next >= 1) {
        stop(true);
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className="hold-confirm relative overflow-hidden rounded-lg border border-[var(--line)] px-3 py-1.5 text-sm"
        onPointerDown={start}
        onPointerUp={() => stop(false)}
        onPointerLeave={() => holding.current && stop(false)}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
            event.preventDefault();
            start();
          }
        }}
        onKeyUp={(event) => {
          if (event.key === "Enter" || event.key === " ") stop(progress < 1);
        }}
      >
        <span className="hold-fill absolute inset-y-0 left-0 bg-[var(--clay)]" style={{ width: `${progress * 100}%` }} />
        <span className="relative">{label}</span>
      </button>
      <button type="button" className="text-xs text-[var(--muted)] underline" onClick={() => setDialog(true)}>
        Confirm without holding
      </button>
      {dialog ? (
        <span role="dialog" aria-label={confirmLabel} className="rounded-2xl border border-[var(--line)] bg-white p-3 text-sm shadow-lg">
          <span className="block">{confirmLabel}</span>
          <span className="mt-2 flex gap-2">
            <button type="button" className="rounded-lg bg-[var(--clay)] px-3 py-1 text-white" onClick={() => { setDialog(false); void onConfirm(); }}>
              Confirm
            </button>
            <button type="button" className="rounded-lg border border-[var(--line)] px-3 py-1" onClick={() => setDialog(false)}>
              Cancel
            </button>
          </span>
        </span>
      ) : null}
    </span>
  );
}

export function ToggleSquash({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={`toggle-squash ${checked ? "is-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-knob" />
      </button>
    </label>
  );
}

export function SearchExpand({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        window.setTimeout(() => inputRef.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`search-expand ${open || value ? "is-open" : ""}`}>
      <button
        type="button"
        className="search-expand-button"
        aria-expanded={open || Boolean(value)}
        aria-label="Search"
        onClick={() => {
          setOpen(true);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        ⌕
      </button>
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="search-expand-input"
      />
      <kbd className="search-expand-hint">⌘K</kbd>
    </div>
  );
}

export function LiquidHeart({ count }: { count?: string }) {
  const [liked, setLiked] = useState(false);
  return (
    <button
      type="button"
      className={`liquid-heart ${liked ? "is-liked" : ""}`}
      aria-pressed={liked}
      aria-label={liked ? "Unlike example post" : "Like example post"}
      onClick={() => setLiked((value) => !value)}
    >
      <span className="liquid-heart-fill" aria-hidden="true" />
      <span aria-hidden="true">♥</span>
      {count ? <span className="text-[10px] text-[var(--muted)]">{count}</span> : null}
    </button>
  );
}
