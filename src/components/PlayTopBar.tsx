"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  menuOpen: boolean;
  menuMode: "drawer" | "link";
  onToggleMenu?: () => void;
  showGuide: boolean;
  compactGuide?: boolean;
  compactHud?: boolean;
  onOpenGuide: () => void;
  center?: ReactNode;
  tutorialActive: boolean;
  reviewingComplete: boolean;
  roundIndex: number;
  roundCount: number;
  revealed: boolean;
  score: number;
  puzzleNumber: number;
  modeLabel?: string | null;
  raiseForMenu?: boolean;
};

function MenuGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
      <path d="M3.5 5.25h13M3.5 10h13M3.5 14.75h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function GuideGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
      <path
        d="M4.2 4.1h5.1c.9 0 1.7.4 2.2 1.1.5-.7 1.3-1.1 2.2-1.1h2.1c.7 0 1.2.5 1.2 1.2v9.3c0 .4-.3.7-.7.7h-3.1c-.8 0-1.5.3-2 1-.5-.7-1.2-1-2-1H4.9c-.4 0-.7-.3-.7-.7V5.3c0-.7.5-1.2 1.2-1.2Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path d="M10 5.4v9.4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

const chromeBtn =
  "play-chrome-btn inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-white/[0.06] px-2.5 text-[13px] font-medium tracking-[0.01em] text-[var(--ink-primary)] shadow-[inset_0_1px_0_rgba(244,239,226,0.06)] transition-[background-color,border-color,transform] duration-150 hover:border-white/[0.2] hover:bg-white/[0.1] active:translate-y-px";

export function PlayTopBar({
  menuOpen,
  menuMode,
  onToggleMenu,
  showGuide,
  compactGuide = false,
  compactHud = false,
  onOpenGuide,
  center,
  tutorialActive,
  reviewingComplete,
  roundIndex,
  roundCount,
  revealed,
  score,
  puzzleNumber,
  modeLabel,
  raiseForMenu = false,
}: Props) {
  const completedRounds = reviewingComplete ? roundCount : roundIndex + (revealed ? 1 : 0);
  const activeRound = reviewingComplete ? roundCount : roundIndex + 1;
  const roundLabel = tutorialActive ? "Warm-up" : `${activeRound}/${roundCount}`;

  const menuButton =
    menuMode === "drawer" ? (
      <button
        type="button"
        data-testid="play-menu-button"
        data-play-overlay-toggle="menu"
        aria-expanded={menuOpen}
        aria-controls="play-nav-menu"
        aria-label="Menu"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onToggleMenu}
        className={`${chromeBtn} ${menuOpen ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]" : ""}`}
      >
        <MenuGlyph />
        <span className={compactHud ? "hidden min-[430px]:inline" : "hidden min-[360px]:inline"}>Menu</span>
      </button>
    ) : (
      <Link href="/" aria-label="Menu" className={chromeBtn}>
        <MenuGlyph />
        <span>Menu</span>
      </Link>
    );

  return (
    <header
      data-testid="play-top-hud"
      className={`play-top-chrome relative shrink-0 pt-[env(safe-area-inset-top)] ${raiseForMenu ? "z-[95]" : "z-30"}`}
    >
      <nav
        aria-label="Primary"
        data-testid="play-top-nav"
        className="flex h-14 flex-nowrap items-center justify-between gap-2 px-3.5 sm:px-5"
      >
        <div className="flex shrink-0 items-center gap-1.5">
          {menuButton}
          {showGuide ? (
            <button
              type="button"
              data-testid="play-guide-button"
              aria-label="Guide"
              onClick={onOpenGuide}
              className={chromeBtn}
            >
              <GuideGlyph />
              <span className={compactGuide ? "hidden min-[420px]:inline" : "hidden min-[360px]:inline"}>Guide</span>
            </button>
          ) : null}
        </div>

        {center ? <div className="flex min-w-0 flex-1 justify-center px-1">{center}</div> : <div className="min-w-0 flex-1" />}

        <div
          data-testid="play-hud-status"
          className="flex shrink-0 items-center gap-1.5"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={roundCount}
          aria-valuenow={completedRounds}
          aria-label={tutorialActive ? "Warm-up round" : `Round ${activeRound} of ${roundCount}`}
        >
          <div className="flex items-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-black/20 px-2 py-1">
            <span className="tnum text-[length:var(--text-xs)] font-semibold text-[var(--ink-primary)]">{roundLabel}</span>
            {!tutorialActive && !compactHud && roundCount <= 5 && (
              <span className="hidden items-center gap-[3px] min-[360px]:flex" aria-hidden="true">
                {Array.from({ length: roundCount }, (_, index) => {
                  const done = index < completedRounds;
                  const active = !reviewingComplete && index === roundIndex && !revealed;
                  return (
                    <span
                      key={index}
                      className={`h-1.5 w-1.5 rounded-full ${
                        done
                          ? "bg-[var(--accent-emerald)]"
                          : active
                            ? "bg-[var(--accent-brass)]"
                            : "bg-white/20"
                      }`}
                    />
                  );
                })}
              </span>
            )}
            <span className="tnum hidden text-[length:var(--text-2xs)] text-[var(--ink-muted)] sm:inline">#{puzzleNumber}</span>
          </div>
          {modeLabel ? (
            <span className="tnum hidden max-w-[9rem] truncate text-[length:var(--text-2xs)] text-[var(--ink-muted)] md:inline">
              {modeLabel}
            </span>
          ) : null}
          <span className="hidden h-5 w-px bg-[#e5d5ad]/20 sm:block" aria-hidden="true" />
          <span className="tnum inline-flex min-h-[32px] items-center gap-1 rounded-[10px] border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-1.5 text-[length:var(--text-xs)] font-semibold text-[var(--accent-brass)] min-[390px]:px-2">
            {score}
            <span className="hidden text-[length:var(--text-2xs)] font-medium tracking-[0.08em] text-[var(--accent-brass)]/80 min-[360px]:inline">
              PTS
            </span>
          </span>
        </div>
      </nav>
    </header>
  );
}
