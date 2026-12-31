"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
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

function DesktopNavLinks({ birdsMode }: { birdsMode: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="hidden min-w-0 items-center gap-0.5 lg:flex">
      {LINKS.map((link) => {
        const active = linkIsActive(link.href, pathname, birdsMode);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex min-h-11 items-center px-2.5 text-sm tracking-[0.01em] transition-colors ${
              active
                ? "text-[var(--accent-brass)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {link.label}
            {active ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-2.5 bottom-1.5 h-px bg-[var(--accent-brass)]"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNavWithSearch() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const birdsMode =
    pathname === "/birds" ||
    ((pathname === "/play" || pathname === "/play/daily") && searchParams.get("mode") === "birds");
  return <DesktopNavLinks birdsMode={birdsMode} />;
}

function HeaderPlayLink({ onDailyGame }: { onDailyGame: boolean }) {
  return (
    <Link
      href="/play"
      data-testid="header-play"
      className="ds-btn-primary ml-auto shrink-0 px-3.5 lg:px-4"
    >
      <span className="lg:hidden">Play</span>
      <span className="hidden lg:inline">{onDailyGame ? "Playing" : "Play"}</span>
    </Link>
  );
}

function HeaderPlayWithSearch() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onDailyGame = pathname === "/play/daily" || (pathname === "/play" && isPlayGameDeepLink(searchParams));
  return <HeaderPlayLink onDailyGame={onDailyGame} />;
}

export function TopNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return (
    <header className="ds-header">
      <div data-testid="top-nav-pills" className="ds-header-bar">
        <button
          ref={menuButtonRef}
          type="button"
          data-testid="header-menu"
          className="ds-icon-btn lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <CloseGlyph /> : <HamburgerGlyph />}
        </button>

        <Link href="/" className="ds-brand" aria-label="Wallacea home">
          <BioTapMark size={26} />
          <span>Wallacea</span>
        </Link>

        <Suspense fallback={<DesktopNavLinks birdsMode={false} />}>
          <DesktopNavWithSearch />
        </Suspense>

        <Suspense fallback={<HeaderPlayLink onDailyGame={false} />}>
          <HeaderPlayWithSearch />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <FieldJournalDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          chrome="site"
          rootId="mobile-primary-nav"
          drawerTestId="site-nav-drawer"
          navLabel="Primary mobile"
        />
      </Suspense>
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
