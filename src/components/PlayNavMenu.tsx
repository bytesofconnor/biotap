"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/play", label: "Play" },
  { href: "/atlas", label: "Atlas" },
  { href: "/profile", label: "Profile" },
  { href: "/groups", label: "Groups" },
  { href: "/play?mode=endless", label: "Practice" },
] as const;

type Props = {
  open: boolean;
  onClose: () => void;
};

export function PlayNavMenu({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[90]" data-testid="play-nav-menu" id="play-nav-menu">
      <button
        type="button"
        data-testid="play-nav-backdrop"
        aria-label="Close menu"
        className="absolute inset-x-0 bottom-0 top-[var(--play-header-offset,calc(3.5rem+env(safe-area-inset-top)))] cursor-pointer bg-[rgba(0,0,0,0.62)]"
        onClick={onClose}
      />
      <nav
        aria-label="Play navigation"
        data-testid="play-nav-drawer"
        className="absolute bottom-0 left-0 top-[var(--play-header-offset,calc(3.5rem+env(safe-area-inset-top)))] z-[91] flex w-[min(86vw,320px)] flex-col border-r border-white/12 bg-[var(--surface-card)] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 shadow-[18px_0_40px_rgba(0,0,0,0.45)]"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-serif text-lg text-[var(--ink-primary)]">Menu</p>
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="btn-ghost inline-flex h-11 min-h-11 w-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-lg text-[var(--ink-primary)]"
          >
            ×
          </button>
        </div>
        <ul className="flex flex-col">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onClose}
                className="flex min-h-11 cursor-pointer items-center text-base text-[var(--ink-primary)]"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>,
    document.body,
  );
}
