"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

// Each page mounts its own header, so remember where the highlight was to glide on from there.
let lastHref: string | null = null;

export function MarketingNav({ links }: { links: string[][] }) {
  const pathname = usePathname();
  const listRef = useRef<HTMLDivElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);

  const glideTo = useCallback((href: string | null, jump = false) => {
    const glide = glideRef.current;
    const link = href ? listRef.current?.querySelector<HTMLElement>(`a[href="${href}"]`) : null;
    if (!glide) return;
    if (!link) {
      glide.style.opacity = "0";
      lastHref = null;
      return;
    }
    // Appear in place when hidden, and glide when already showing.
    if (jump || glide.style.opacity !== "1") {
      glide.style.transition = "none";
      glide.style.left = `${link.offsetLeft}px`;
      glide.style.width = `${link.offsetWidth}px`;
      void glide.offsetWidth;
      glide.style.transition = "";
    }
    glide.style.left = `${link.offsetLeft}px`;
    glide.style.width = `${link.offsetWidth}px`;
    glide.style.opacity = "1";
    lastHref = href;
  }, []);

  const rest = useCallback(() => {
    glideTo(links.some(([href]) => href === pathname) ? pathname : null);
  }, [glideTo, links, pathname]);

  useEffect(() => {
    if (lastHref) glideTo(lastHref, true);
    rest();
    // Link widths change when the web font loads or the window crosses the menu breakpoint.
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) first = false;
      else glideTo(lastHref, true);
    });
    if (listRef.current) observer.observe(listRef.current);
    return () => observer.disconnect();
  }, [glideTo, rest]);

  return (
    <div ref={listRef} className="relative hidden items-center sm:flex" onMouseLeave={rest} onBlur={rest}>
      <span ref={glideRef} aria-hidden="true" className="nav-glide" />
      {links.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="relative whitespace-nowrap rounded-full px-1.5 py-2 text-xs text-[var(--muted)] transition-colors md:px-2 md:text-[13px] lg:px-3 lg:text-sm hover:text-[var(--ink)] aria-[current=page]:text-[var(--ink)]"
          onMouseEnter={() => glideTo(href)}
          onFocus={() => glideTo(href)}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
