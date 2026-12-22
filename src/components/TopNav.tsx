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
    <header className="safe-pad-top relative z-20 flex items-center justify-between gap-2 px-3 py-2 md:gap-3 md:px-8 md:py-3">
      <Link
        href="/"
        className="inline-flex min-h-11 min-w-11 items-center gap-2 font-serif text-xl tracking-tight text-[var(--ink-primary)] md:text-2xl"
      >
        <BioTapMark size={28} title="BioTap" />
        BioTap
      </Link>
      <nav aria-label="Primary" className="flex min-w-0 flex-nowrap items-center justify-end gap-0.5 text-xs text-[var(--ink-secondary)] md:gap-2 md:text-sm">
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
              className={`btn-ghost touch-target inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 py-2 md:px-3 ${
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
