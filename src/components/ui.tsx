import Link from "next/link";
import { Magnetic } from "@/components/motion";

export function Mark({ tone = "ink" }: { tone?: "ink" | "light" }) {
  return (
    <Link href="/" aria-label="PostRooted home" className={`inline-flex items-center gap-2 ${tone === "light" ? "text-white" : "text-[var(--ink)]"}`}>
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--pine)] text-sm text-white">P</span>
      <span className="serif text-xl tracking-tight">PostRooted</span>
    </Link>
  );
}

export function Button({
  children,
  href,
  type = "button",
  tone = "pine",
  onClick,
  disabled,
  magnetic = false,
  round = false,
}: {
  children: React.ReactNode;
  href?: string;
  type?: "button" | "submit";
  tone?: "pine" | "ghost" | "clay";
  onClick?: () => void;
  disabled?: boolean;
  magnetic?: boolean;
  round?: boolean;
}) {
  const cls =
    tone === "pine"
      ? "bg-[var(--pine)] text-white hover:bg-[var(--pine-dark)]"
      : tone === "clay"
        ? "bg-[var(--clay)] text-white"
        : "border border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--paper)]";
  const className = `inline-flex items-center justify-center ${round ? "rounded-full" : "rounded-lg"} px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${cls}`;
  const control = href ? <Link href={href} className={className}>{children}</Link> : (
    <button type={type} className={className} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
  return magnetic ? <Magnetic>{control}</Magnetic> : control;
}

export function Card({ children, className = "", corners = "rounded-3xl" }: { children: React.ReactNode; className?: string; corners?: string }) {
  return <section className={`${corners} border border-[var(--line)] bg-[var(--card)] p-5 shadow-[0_1px_0_rgba(28,23,20,0.04)] ${className}`}>{children}</section>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card corners="rounded-lg">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="serif mt-2 text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-sm text-[var(--muted)]">{hint}</p> : null}
    </Card>
  );
}
