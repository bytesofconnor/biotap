"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSignedIn } from "@/components/auth/AuthState";
import { useSignOut } from "@/components/auth/SignOutProvider";
import { FlightDownload } from "@/components/FlightDownload";
import { SPECIES_COUNT, SPECIES_ID_SET } from "@/data/catalogMeta";
import { rankProgress } from "@/domain/atlas";
import { todayIso, visibleStreak } from "@/domain/daily";
import {
  atlasSubtitle,
  discoveredCopy,
  fieldNavItemIsActive,
  type FieldNavItemId,
} from "@/lib/fieldNav";
import { usePlayerStore } from "@/lib/player-store";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

type Chrome = "play" | "site";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenGuide?: () => void;
  chrome: Chrome;
  rootId: string;
  rootTestId?: string;
  backdropTestId?: string;
  drawerTestId?: string;
  navLabel: string;
};

type NavItem = {
  id: FieldNavItemId;
  href: string;
  label: string;
  subtitle: string;
  icon: ReactNode;
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true" className="h-5 w-5">
      {children}
    </svg>
  );
}

function DailyIcon() {
  return (
    <NavIcon>
      <rect x="3.2" y="4.2" width="13.6" height="12.2" rx="2" stroke="currentColor" strokeWidth="1.45" />
      <path d="M3.2 8h13.6" stroke="currentColor" strokeWidth="1.35" />
      <path d="M7 2.8v2.6M13 2.8v2.6" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <circle cx="7.2" cy="11.4" r="0.85" fill="currentColor" />
      <circle cx="10" cy="11.4" r="0.85" fill="currentColor" />
      <circle cx="12.8" cy="11.4" r="0.85" fill="currentColor" />
      <circle cx="8.6" cy="13.8" r="0.85" fill="currentColor" />
      <circle cx="11.4" cy="13.8" r="0.85" fill="currentColor" />
    </NavIcon>
  );
}

function BirdsIcon() {
  return (
    <NavIcon>
      <path
        d="M3.2 11.4c2.6-.4 4.6-1.8 5.8-4.1.6 1.7 1.8 2.8 3.5 3.2 1.5.4 3-.1 4.3-1.2.4 1.8-.2 3.5-1.6 4.7-1.6 1.4-3.8 1.8-6.1 1.2"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14.8 8.2 17.4 7.4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M8.6 14.8c.2 1.2-.2 2.2-1.1 3" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="13.9" cy="8.6" r="0.65" fill="currentColor" />
    </NavIcon>
  );
}

function ConnectionsIcon() {
  return (
    <NavIcon>
      <rect x="3.2" y="3.2" width="5.4" height="5.4" rx="1.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11.4" y="3.2" width="5.4" height="5.4" rx="1.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="3.2" y="11.4" width="5.4" height="5.4" rx="1.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11.4" y="11.4" width="5.4" height="5.4" rx="1.1" stroke="currentColor" strokeWidth="1.4" />
    </NavIcon>
  );
}

function DeepTimeIcon() {
  return (
    <NavIcon>
      <circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10 3.6v12.8M4.2 8.2c2.2 1 4.2 1.4 5.8 1.4s3.6-.4 5.8-1.4M4.2 11.8c2.2-1 4.2-1.4 5.8-1.4s3.6.4 5.8 1.4" stroke="currentColor" strokeWidth="1.2" />
    </NavIcon>
  );
}

function TransectIcon() {
  return (
    <NavIcon>
      <path d="M10 3.2v13.6" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <path d="M6.4 6.2h7.2M5.6 10h8.8M6.8 13.8h6.4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <circle cx="10" cy="10" r="1.35" fill="currentColor" />
    </NavIcon>
  );
}

function CousinsIcon() {
  return (
    <NavIcon>
      <circle cx="10" cy="4.4" r="1.55" stroke="currentColor" strokeWidth="1.35" />
      <path d="M10 6v3.1" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M5.4 12.1V9.1h9.2v3" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5.4" cy="14.6" r="1.55" stroke="currentColor" strokeWidth="1.35" />
      <circle cx="14.6" cy="14.6" r="1.55" stroke="currentColor" strokeWidth="1.35" />
    </NavIcon>
  );
}

function PracticeIcon() {
  return (
    <NavIcon>
      <path
        d="M15.4 8.1A5.5 5.5 0 1 1 10 4.5"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path d="M10 2.6v3.8l2.7-1.9" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </NavIcon>
  );
}

function ScanIcon() {
  return (
    <NavIcon>
      <path d="M4.2 7.1V4.8h2.3M15.8 4.8h2.3v2.3M18.1 12.9v2.3h-2.3M6.5 15.2H4.2v-2.3" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <circle cx="10" cy="10" r="2.35" stroke="currentColor" strokeWidth="1.4" />
    </NavIcon>
  );
}

function AtlasIcon() {
  return (
    <NavIcon>
      <path
        d="M3.4 5.1 8 3.6l4 1.6 4.6-1.5v11.2L12 16.4l-4-1.6-4.6 1.5V5.1Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path d="M8 3.6v11.2M12 5.2v11.2" stroke="currentColor" strokeWidth="1.25" />
    </NavIcon>
  );
}

function GroupsIcon() {
  return (
    <NavIcon>
      <circle cx="7.2" cy="7.1" r="2.15" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="13.1" cy="7.6" r="1.8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.4 15.4c.4-2.3 2-3.5 3.8-3.5s3.4 1.2 3.8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M11.4 12.4c1.3-.3 2.7.3 3.4 1.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </NavIcon>
  );
}

function ProfileIcon() {
  return (
    <NavIcon>
      <circle cx="10" cy="7.1" r="2.4" stroke="currentColor" strokeWidth="1.45" />
      <path d="M4.6 16c.6-2.8 2.6-4.2 5.4-4.2s4.8 1.4 5.4 4.2" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    </NavIcon>
  );
}

function RankingsIcon() {
  return (
    <NavIcon>
      <path d="M4 15.5V9.2M10 15.5V4.5M16 15.5v-4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M3.2 15.5h13.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </NavIcon>
  );
}

function HomeIcon() {
  return (
    <NavIcon>
      <path d="M3.6 9.2 10 3.8l6.4 5.4" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.4 8.6V16h9.2V8.6" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    </NavIcon>
  );
}

function GuideIcon() {
  return (
    <NavIcon>
      <path
        d="M4.1 4.2h5c.9 0 1.6.4 2.1 1.1.5-.7 1.2-1.1 2.1-1.1h2.6c.6 0 1.1.5 1.1 1.1v9.2c0 .4-.3.7-.7.7h-3.1c-.8 0-1.5.3-2 1-.5-.7-1.2-1-2-1H4.8c-.4 0-.7-.3-.7-.7V5.3c0-.6.5-1.1 1-1.1Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M10 5.5v9.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </NavIcon>
  );
}

function FlameIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        d="M10.2 17.2c-3.1 0-5.4-2.1-5.4-5 0-2.4 1.5-3.8 2.6-5.4.3 1.5 1.2 2.4 2.3 2.8-.2-2.3.8-4.4 2.8-6.1.2 2.3 1.3 3.6 2.5 4.8 1.1 1.1 1.8 2.3 1.8 3.9 0 2.9-2.4 5-6.6 5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FieldJournalDrawer({
  open,
  onClose,
  onOpenGuide,
  rootId,
  rootTestId,
  backdropTestId,
  drawerTestId,
  navLabel,
}: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { atlas, stats } = usePlayerStore();
  const signedIn = useSignedIn();
  const { requestSignOut, signingOut } = useSignOut();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const swipeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    axis: "undecided" | "horizontal" | "vertical";
  } | null>(null);
  const [present, setPresent] = useState(open);
  const [visible, setVisible] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);

  if (open && !present) {
    setPresent(true);
    setDragX(0);
    setDragging(false);
  }

  const closeForNavigation = () => {
    setPresent(false);
    setVisible(false);
    onClose();
  };

  const discovered = atlas.length;
  const total = SPECIES_COUNT;
  const found = atlas.reduce((count, entry) => count + (SPECIES_ID_SET.has(entry.speciesId) ? 1 : 0), 0);
  const mastery = total === 0 ? 0 : Math.round((found / total) * 100);
  const rankTitle = rankProgress(discovered, mastery).current.title;
  const streak = visibleStreak(stats.streak, todayIso());
  const progress = total === 0 ? 0 : Math.round((discovered / total) * 100);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (open) {
      restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const frame = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const hide = window.requestAnimationFrame(() => setVisible(false));
    const delay = prefersReducedMotion() ? 160 : 280;
    const timer = window.setTimeout(() => {
      setPresent(false);
      setVisible(false);
    }, delay);
    return () => {
      window.cancelAnimationFrame(hide);
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !present) return;
    const scrollY = window.scrollY;
    const { body, documentElement } = document;
    const previous = {
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
      htmlOverflow: documentElement.style.overflow,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";
    (closeRef.current ?? drawerRef.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const node = drawerRef.current;
      if (!node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.hasAttribute("disabled") && el.tabIndex !== -1 && el.getClientRects().length > 0,
      );
      if (items.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      body.style.position = previous.bodyPosition;
      body.style.top = previous.bodyTop;
      body.style.left = previous.bodyLeft;
      body.style.right = previous.bodyRight;
      body.style.width = previous.bodyWidth;
      body.style.overflow = previous.bodyOverflow;
      documentElement.style.overflow = previous.htmlOverflow;
      if (typeof window.scrollTo === "function") window.scrollTo(0, scrollY);
      document.removeEventListener("keydown", onKey);
      restoreRef.current?.focus();
    };
  }, [open, present]);

  const updateFades = () => {
    const node = scrollRef.current;
    if (!node) return;
    const maxScroll = node.scrollHeight - node.clientHeight;
    setFadeTop(node.scrollTop > 4);
    setFadeBottom(maxScroll - node.scrollTop > 4);
  };

  useEffect(() => {
    if (!present) return;
    updateFades();
    const node = scrollRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updateFades());
    observer.observe(node);
    return () => observer.disconnect();
  }, [present, visible, discovered, signedIn]);

  if (!present || typeof document === "undefined") return null;

  const playItems: NavItem[] = [
    { id: "daily", href: "/play/daily", label: "Daily 5", subtitle: "Today's 5 species", icon: <DailyIcon /> },
    { id: "birds", href: "/birds", label: "Birds", subtitle: "Listen by ear", icon: <BirdsIcon /> },
    { id: "cousins", href: "/cousins", label: "Relatives", subtitle: "Close family or distant lookalikes", icon: <CousinsIcon /> },
    { id: "practice", href: "/play/daily?mode=endless", label: "Practice", subtitle: "Endless & themed", icon: <PracticeIcon /> },
    { id: "connections", href: "/connections", label: "Connections", subtitle: "Daily 3×3 nature grid", icon: <ConnectionsIcon /> },
    { id: "transect", href: "/transect", label: "Transect", subtitle: "Depth to peaks", icon: <TransectIcon /> },
    { id: "deepTime", href: "/deep-time", label: "Deep Time", subtitle: "Extinct species on ancient Earth", icon: <DeepTimeIcon /> },
  ];
  const exploreItems: NavItem[] = [
    {
      id: "atlas",
      href: "/atlas",
      label: "Field Atlas",
      subtitle: atlasSubtitle(discovered, total),
      icon: <AtlasIcon />,
    },
    {
      id: "scan",
      href: "/scan",
      label: "Bio-Scanner",
      subtitle: "Identify a wildlife photo",
      icon: <ScanIcon />,
    },
    { id: "groups", href: "/groups", label: "Groups", subtitle: "Play with friends", icon: <GroupsIcon /> },
    { id: "profile", href: "/profile", label: "Profile", subtitle: "Scores & archive", icon: <ProfileIcon /> },
    { id: "rankings", href: "/rankings", label: "Rankings", subtitle: "Field scientist ladders", icon: <RankingsIcon /> },
  ];

  const onSwipePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    swipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      axis: "undecided",
    };
  };

  const onSwipePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipe.startX;
    const dy = event.clientY - swipe.startY;
    if (swipe.axis === "undecided") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipe.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? "horizontal" : "vertical";
      if (swipe.axis === "horizontal") {
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }
    if (swipe.axis !== "horizontal") return;
    swipe.lastX = event.clientX;
    if (!prefersReducedMotion()) setDragX(Math.min(0, dx));
  };

  const endSwipe = (event: ReactPointerEvent<HTMLDivElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipe.startX;
    const shouldClose = swipe.axis === "horizontal" && dx < -56;
    swipeRef.current = null;
    setDragging(false);
    setDragX(0);
    if (shouldClose) onClose();
  };

  const drawerTransform = visible ? `translateX(${dragX}px)` : undefined;

  return createPortal(
    <div
      className={`field-journal-root fixed inset-0 z-[110]${open ? "" : " pointer-events-none"}`}
      data-open={visible ? "true" : "false"}
      data-testid={rootTestId}
      id={open ? rootId : undefined}
      aria-hidden={!open}
    >
      <button
        type="button"
        data-testid={backdropTestId}
        aria-label="Close menu"
        tabIndex={-1}
        className="field-journal-backdrop absolute inset-0 cursor-pointer bg-[rgba(4,10,8,0.58)] backdrop-blur-[8px]"
        onClick={onClose}
      />
      <div
        ref={drawerRef}
        aria-labelledby={titleId}
        aria-modal="true"
        role="dialog"
        data-testid={drawerTestId}
        data-dragging={dragging ? "true" : "false"}
        tabIndex={-1}
        className="field-journal-drawer absolute bottom-0 left-0 top-0 z-[111] flex w-[min(88vw,352px)] max-w-full flex-col overflow-hidden bg-[var(--surface-card)]"
        style={drawerTransform ? { transform: drawerTransform } : undefined}
        onPointerDown={onSwipePointerDown}
        onPointerMove={onSwipePointerMove}
        onPointerUp={endSwipe}
        onPointerCancel={endSwipe}
      >
        <h2 id={titleId} className="sr-only">
          Wallacea
        </h2>
        <div className="field-journal-toolbar flex shrink-0 items-center gap-2 border-b border-[var(--border-subtle)] pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] pr-3 pl-[max(0.5rem,env(safe-area-inset-left))]">
          <button
            ref={closeRef}
            type="button"
            data-testid="drawer-close"
            aria-label="Close menu"
            onClick={onClose}
            className="inline-flex h-11 min-h-11 w-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-control)] text-[var(--ink-primary)]"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M7 7l10 10M17 7L7 17" strokeLinecap="round" />
            </svg>
          </button>
          <p className="text-[length:var(--text-xs)] font-semibold tracking-[0.16em] text-[var(--ink-muted)]">MENU</p>
        </div>

        <div className="relative min-h-0 flex-1">
          <div
            ref={scrollRef}
            data-testid="drawer-scroll"
            onScroll={updateFades}
            className="field-journal-scroll h-full overflow-y-auto overscroll-contain pb-3 pt-3 pr-3 pl-[max(0.75rem,env(safe-area-inset-left))]"
          >
          <section
            data-testid="field-status-strip"
            className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2 text-[var(--accent-brass)]">
              <FlameIcon />
              <p className="min-w-0 truncate text-[length:var(--text-xs)] text-[var(--ink-primary)]">
                <span className="tnum font-semibold">{streak}</span>
                <span className="text-[var(--ink-secondary)]"> day streak</span>
                <span className="text-[var(--ink-muted)]"> · </span>
                <span className="text-[var(--ink-secondary)]">{rankTitle}</span>
              </p>
            </div>
            <div className="mt-2">
              <div
                className="h-1.5 overflow-hidden rounded-full bg-[var(--track-bg)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={discovered}
                aria-label={`${discovered} of ${total} species discovered`}
              >
                <span
                  className="block h-full rounded-full bg-[var(--accent-emerald)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-[length:var(--text-2xs)] leading-snug text-[var(--ink-secondary)]">
                {discoveredCopy(discovered, total)}
              </p>
            </div>
          </section>

          <nav aria-label={navLabel}>
            <NavGroup title="PLAY" items={playItems} pathname={pathname} searchParams={searchParams} onNavigate={closeForNavigation} />
            <NavGroup
              title="EXPLORE"
              items={exploreItems}
              pathname={pathname}
              searchParams={searchParams}
              onNavigate={closeForNavigation}
            />
          </nav>
          </div>
          <div
            aria-hidden="true"
            className={`field-journal-fade field-journal-fade-top${fadeTop ? " is-visible" : ""}`}
          />
          <div
            aria-hidden="true"
            className={`field-journal-fade field-journal-fade-bottom${fadeBottom ? " is-visible" : ""}`}
          />
        </div>

        <footer className="shrink-0 border-t border-[var(--border-subtle)] pb-[max(16px,calc(env(safe-area-inset-bottom)+8px))] pt-3 pr-3 pl-[max(0.75rem,env(safe-area-inset-left))]">
          <FlightDownload variant="drawer" />
          {signedIn ? (
            <button
              type="button"
              data-testid="drawer-sign-out"
              disabled={signingOut}
              onClick={() => {
                closeForNavigation();
                requestSignOut();
              }}
              className="mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-control)] px-3 text-sm text-[var(--ink-primary)]"
            >
              Sign out
            </button>
          ) : null}
          <div className="mt-2 flex items-center gap-2">
            <FooterAction
              href="/"
              label="Home"
              icon={<HomeIcon />}
              active={fieldNavItemIsActive("home", pathname, searchParams)}
              onClick={closeForNavigation}
            />
            {onOpenGuide ? (
              <button
                type="button"
                onClick={() => {
                  closeForNavigation();
                  onOpenGuide();
                }}
                className="inline-flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[var(--border-control)] px-3 text-sm text-[var(--ink-primary)]"
              >
                <span className="text-[var(--ink-secondary)]">
                  <GuideIcon />
                </span>
                Field Guide
              </button>
            ) : null}
          </div>
          <p className="mt-2.5 px-1 pb-0.5 text-center font-serif text-[length:var(--text-xs)] italic leading-snug text-[var(--ink-muted)]">
            Every guess reveals why life lives where it does.
          </p>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

function NavGroup({
  title,
  items,
  pathname,
  searchParams,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
  searchParams: { get(name: string): string | null };
  onNavigate: () => void;
}) {
  return (
    <section className="mt-3">
      <h2 className="px-1 text-[length:var(--text-2xs)] font-semibold tracking-[0.16em] text-[var(--ink-muted)]">{title}</h2>
      <ul className="mt-1.5 flex flex-col gap-1">
        {items.map((item) => {
          const active = fieldNavItemIsActive(item.id, pathname, searchParams);
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={`relative flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[12px] border px-2 py-1.5 ${
                  active
                    ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
                    : "border-transparent text-[var(--ink-primary)] hover:bg-white/[0.04]"
                }`}
              >
                {active ? (
                  <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[var(--accent-brass)]" />
                ) : null}
                <span
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                    active ? "bg-[rgba(229,179,92,0.16)] text-[var(--accent-brass)]" : "bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-tight">{item.label}</span>
                  <span className={`block truncate text-[length:var(--text-2xs)] leading-tight ${active ? "text-[var(--accent-brass)]/80" : "text-[var(--ink-muted)]"}`}>
                    {item.subtitle}
                  </span>
                </span>
                {active ? (
                  <span className="shrink-0 rounded-full border border-[var(--border-accent)] px-1.5 py-0.5 text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
                    HERE
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FooterAction({
  href,
  label,
  icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`inline-flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[12px] border px-3 text-sm ${
        active
          ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
          : "border-[var(--border-control)] text-[var(--ink-primary)]"
      }`}
    >
      <span className={active ? "text-[var(--accent-brass)]" : "text-[var(--ink-secondary)]"}>{icon}</span>
      {label}
      {active ? <span className="sr-only">HERE</span> : null}
    </Link>
  );
}
