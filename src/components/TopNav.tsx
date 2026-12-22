"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/play", label: "Today's Globe", shortLabel: "Globe" },
  { href: "/play?mode=birds", label: "Birds", shortLabel: "Birds" },
  { href: "/atlas", label: "Field Atlas", shortLabel: "Atlas" },
  { href: "/stats", label: "Stats", shortLabel: "Stats" },
];

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="safe-pad-top relative z-20 flex items-center justify-between gap-2 px-3 py-2 md:gap-3 md:px-8 md:py-3">
      <Link
        href="/"
        className="inline-flex min-h-11 min-w-11 items-center font-serif text-xl tracking-tight text-[#eef3ee] md:text-2xl"
      >
        BioTap
      </Link>
      <nav className="flex min-w-0 flex-nowrap items-center justify-end gap-0.5 text-xs text-[#c5d2cb] md:gap-2 md:text-sm">
        {LINKS.map((link) => {
          const active =
            link.href === "/play"
              ? pathname === "/play"
              : pathname.startsWith(link.href.split("?")[0] ?? link.href) &&
                (link.href.includes("birds") ? false : true);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 py-2 transition md:px-3 ${
                active ? "bg-white/8 text-[#e6a84c]" : "hover:bg-white/5 hover:text-white"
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
