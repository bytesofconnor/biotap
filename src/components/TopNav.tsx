"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/play", label: "Today's Globe" },
  { href: "/play?mode=birds", label: "Birds" },
  { href: "/atlas", label: "Field Atlas" },
  { href: "/stats", label: "Stats" },
];

export function TopNav() {
  const pathname = usePathname();

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 md:px-8">
      <Link href="/" className="font-serif text-xl tracking-tight text-[#eef3ee] md:text-2xl">
        BioTap
      </Link>
      <nav className="flex flex-wrap items-center justify-end gap-1 text-xs text-[#c5d2cb] md:gap-2 md:text-sm">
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
              className={`rounded-full px-2.5 py-1 transition ${
                active ? "bg-white/8 text-[#e6a84c]" : "hover:bg-white/5 hover:text-white"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
