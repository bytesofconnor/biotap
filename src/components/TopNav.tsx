"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BioTapMark } from "@/components/art/BioTapIcons";

const LINKS = [
  { href: "/play", label: "Today's Globe", shortLabel: "Globe" },
  { href: "/play?mode=birds", label: "Birds", shortLabel: "Birds" },
  { href: "/atlas", label: "Field Atlas", shortLabel: "Atlas" },
  { href: "/stats", label: "Stats", shortLabel: "Stats" },
  { href: "/groups", label: "Groups", shortLabel: "Groups" },
];

export function TopNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const birdsMode = pathname === "/play" && searchParams.get("mode") === "birds";

  return (
    <header className="safe-pad-top relative z-20 flex items-center justify-between gap-1.5 px-2 py-2 md:gap-3 md:px-8 md:py-3">
      <Link
        href="/"
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 font-serif text-lg tracking-tight text-[var(--ink-primary)] md:gap-2 md:text-2xl"
      >
        <BioTapMark size={28} title="BioTap" />
        <span className="max-[339px]:sr-only">BioTap</span>
      </Link>
      <nav
        aria-label="Primary"
        data-testid="top-nav-pills"
        className="flex min-w-0 flex-nowrap items-center justify-end gap-0.5 text-[11px] text-[var(--ink-secondary)] md:gap-2 md:text-sm"
      >
        {LINKS.map((link) => {
          const path = link.href.split("?")[0] ?? link.href;
          const active =
            link.href === "/play"
              ? (pathname === "/" || pathname === "/play") && !birdsMode
              : link.href.includes("birds")
                ? birdsMode
                : pathname === path || pathname.startsWith(`${path}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`btn-ghost touch-target inline-flex min-h-11 min-w-0 items-center justify-center whitespace-nowrap rounded-full px-1.5 py-2 md:min-w-11 md:px-3 ${
                active
                  ? "border-[var(--border-control)] bg-[var(--surface-elevated)] text-[var(--accent-brass)]"
                  : "border-transparent hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="md:hidden">{link.shortLabel}</span>
              <span className="hidden md:inline">{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
