"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BioTapMark } from "@/components/art/BioTapIcons";
import { FieldJournalDrawer } from "@/components/FieldJournalDrawer";
import { isPlayGameDeepLink } from "@/lib/playDeepLink";

const LINKS = [
  { href: "/play", label: "Play" },
  { href: "/birds", label: "Birds" },
  { href: "/connections", label: "Connections" },
  { href: "/cousins", label: "Relatives" },
  { href: "/transect", label: "Transect" },
  { href: "/atlas", label: "Atlas" },
  { href: "/profile", label: "Profile" },
  { href: "/groups", label: "Groups" },
  { href: "/rankings", label: "Rankings" },
];

function linkIsActive(href: string, pathname: string, birdsMode: boolean) {
  if (href === "/play") return pathname === "/play" || pathname === "/play/daily" || pathname.startsWith("/play/");
  if (href === "/birds" || href.includes("birds")) return birdsMode;
  const path = href.split("?")[0] ?? href;
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function TopNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const birdsMode =
    pathname === "/birds" ||
    ((pathname === "/play" || pathname === "/play/daily") && searchParams.get("mode") === "birds");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const onDailyGame = pathname === "/play/daily" || (pathname === "/play" && isPlayGameDeepLink(searchParams));

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e8e3d5]/10 bg-[#09120e]/85 backdrop-blur-md">
      <div
        data-testid="top-nav-pills"
        className="mx-auto flex h-16 max-w-[var(--container-max)] items-center justify-between gap-3 px-3 md:px-8"
      >
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 font-serif text-xl tracking-tight text-[var(--ink-primary)]"
        >
          <BioTapMark size={28} title="BioTap" />
          <span>BioTap</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => {
            const active = linkIsActive(link.href, pathname, birdsMode);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`relative inline-flex min-h-11 items-center px-3 text-sm tracking-[0.01em] transition-colors ${
                  active
                    ? "text-[var(--accent-brass)]"
                    : "text-[var(--ink-secondary)] hover:text-[#f3ead7]"
                }`}
              >
                {link.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-1.5 h-px bg-[var(--accent-brass)]"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/play"
            data-testid="header-play"
            className="btn-primary inline-flex h-11 min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-sm shadow-[0_4px_14px_rgba(229,179,92,0.22)] lg:px-4"
          >
            <span className="lg:hidden">Play</span>
            <span className="hidden lg:inline">{onDailyGame ? "Playing" : "Play"}</span>
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            data-testid="header-menu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#e8e3d5]/15 text-[var(--ink-primary)] lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseGlyph /> : <HamburgerGlyph />}
          </button>
        </div>
      </div>

      <FieldJournalDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        chrome="site"
        rootId="mobile-primary-nav"
        drawerTestId="site-nav-drawer"
        navLabel="Primary mobile"
      />
    </header>
  );
}

function HamburgerGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 7h14M5 12h14M5 17h14" strokeLinecap="round" />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 7l10 10M17 7L7 17" strokeLinecap="round" />
    </svg>
  );
}
