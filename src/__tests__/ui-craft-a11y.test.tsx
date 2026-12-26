import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/AppShell";
import { AtlasView } from "@/components/AtlasView";
import { GroupsView } from "@/components/GroupsView";
import { PlayGame } from "@/components/PlayGame";
import { RealmMasteryCard } from "@/components/MasteryDashboard";
import { TopNav } from "@/components/TopNav";
import { VersusScoreCard } from "@/components/VersusScoreCard";
import { SPECIES_CATALOG } from "@/data";
import type { RunResult } from "@/domain/types";
import { notifyPlayerStore } from "@/lib/player-store";

const nav = vi.hoisted(() => ({
  pathname: "/",
  search: "",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ replace: vi.fn(), prefetch: vi.fn(), push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/LazyGlobeCanvas", () => ({
  GlobeCanvas: ({ onTap }: { onTap?: (tap: { lng: number; lat: number }) => void }) => (
    <button type="button" data-testid="globe" onClick={() => onTap?.({ lng: -74, lat: 40 })}>
      globe
    </button>
  ),
}));

vi.mock("@/components/LazySpecimenViewer3D", () => ({
  LazySpecimenViewer3D: ({ commonName }: { commonName: string }) => (
    <canvas data-testid="specimen-3d-canvas" aria-label={`3D specimen of ${commonName}`} />
  ),
}));

vi.mock("@/lib/audio", () => ({
  setMuted: vi.fn(),
  unlockAudioFromGesture: vi.fn(),
  playSoundToggleChime: vi.fn(),
}));
vi.mock("@/lib/birdAudio", () => ({
  playBirdsong: vi.fn(async () => ({ caption: "", durationMs: 0 })),
  stopBirdsong: vi.fn(),
  syncBirdMute: vi.fn(),
}));
vi.mock("@/lib/sfx", () => ({
  playPinDrop: vi.fn(async () => undefined),
  playRevealCue: vi.fn(async () => undefined),
  playRoundAdvance: vi.fn(async () => undefined),
}));

const TOKENS = readFileSync(path.resolve(__dirname, "../styles/tokens.css"), "utf8");

function sampleRun(): RunResult {
  const ids = SPECIES_CATALOG.slice(0, 5).map((species) => species.id) as [
    string,
    string,
    string,
    string,
    string,
  ];
  return {
    id: "daily-test",
    date: "2026-12-22",
    mode: "daily",
    puzzleNumber: 356,
    guesses: ids.map((speciesId) => ({
      speciesId,
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 1200,
      insideRange: false,
      tappedRealm: null,
      baseScore: 40,
      multiplier: 1,
      points: 40,
      percent: 40,
    })),
    totalScore: 200,
    maxScore: 1000,
    perfects: 0,
    completedAt: "2026-12-22T12:00:00.000Z",
  };
}

describe("UI craft and accessibility", () => {
  beforeEach(() => {
    nav.pathname = "/";
    nav.search = "";
    window.localStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    notifyPlayerStore();
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1280 });
  });

  it("exposes the skip link first and marks Daily 5 as the current page", async () => {
    const user = userEvent.setup();
    nav.pathname = "/play";
    render(
      <>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppShell>
          <h1>Living Earth</h1>
        </AppShell>
      </>,
    );
    await user.tab();
    const skip = screen.getByRole("link", { name: "Skip to main content" });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute("href", "#main-content");
    const current = screen.getByRole("link", { current: "page" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.getAttribute("href")).toBe("/play");
    expect(current).toHaveTextContent("Daily 5");
  });

  it("flips HUD toggle aria-pressed and keeps SCORE off the button tree", async () => {
    const user = userEvent.setup();
    nav.pathname = "/play";
    render(<PlayGame />);
    expect(screen.getByText(/PTS/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /PTS|SCORE/ })).not.toBeInTheDocument();

    expect(screen.queryByRole("button", { name: "MUTE" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sound" })).not.toBeInTheDocument();

    const hints = screen.getByRole("button", { name: "Hints" });
    expect(hints).toHaveAttribute("aria-expanded", "false");
    await user.click(hints);
    expect(hints).toHaveAttribute("aria-expanded", "true");
    await user.click(hints);
    expect(hints).toHaveAttribute("aria-expanded", "false");

    await user.click(screen.getByTestId("play-settings-button"));
    const lat = await screen.findByRole("switch", { name: "Latitude guides" });
    expect(lat).toHaveAttribute("aria-checked", "true");
    await user.click(lat);
    expect(lat).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByRole("button", { name: "Close" }));

    await user.click(screen.getByTestId("globe"));
    const forces = await screen.findByRole("button", { name: "Earth forces overlay" });
    expect(forces).toHaveAttribute("aria-pressed", "false");
    await user.click(forces);
    expect(forces).toHaveAttribute("aria-pressed", "true");
  });

  it("toggles Field Note disclosure aria-expanded and aria-controls", async () => {
    const user = userEvent.setup();
    nav.pathname = "/play";
    render(<PlayGame />);
    await user.click(screen.getByTestId("globe"));
    await user.click(await screen.findByTestId("why-here-skip"));
    const desktopToggle = await screen.findByRole("button", { name: /Field Note/ });
    expect(desktopToggle).toHaveAttribute("aria-expanded", "false");
    expect(desktopToggle).toHaveAttribute("aria-controls", "field-note-panel");
    await user.click(desktopToggle);
    expect(desktopToggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("field-note-panel")).toBeTruthy();
  });

  it("toggles the mobile Field note disclosure", async () => {
    const user = userEvent.setup();
    nav.pathname = "/play";
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 390 });
    render(<PlayGame />);
    await waitFor(() => {
      expect(window.innerWidth).toBe(390);
    });
    await user.click(await screen.findByTestId("place-pin-cta"));
    await user.click(screen.getByTestId("globe"));
    const lock = screen.queryByRole("button", { name: "Lock In Guess" });
    if (lock) await user.click(lock);
    await user.click(await screen.findByTestId("why-here-skip"));
    const expand = await screen.findByTestId("field-note-toggle");
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(expand).toHaveAttribute("aria-controls", "field-note-panel");
    await user.click(expand);
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  it("announces round start and guess reveal in a polite live region", async () => {
    const user = userEvent.setup();
    nav.pathname = "/play";
    render(<PlayGame />);
    const live = await screen.findByRole("status");
    expect(live).toHaveAttribute("aria-live", "polite");
    await waitFor(() => {
      expect(live.textContent).toMatch(/Round 1 of 5: Find .+\. Clues:/);
    });
    await user.click(screen.getByTestId("globe"));
    await waitFor(() => {
      expect(live.textContent).toMatch(/% accuracy/);
      expect(live.textContent).toMatch(/kilometers from nearest native range/);
      expect(live.textContent).toMatch(/plus \d+ points/);
    });
  });

  it("gives the Versus Score Card dialog semantics, Escape close, and focus restore", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const trigger = document.createElement("button");
    trigger.textContent = "Open versus";
    document.body.appendChild(trigger);
    trigger.focus();

    const ids = SPECIES_CATALOG.slice(0, 5).map((species) => species.id) as [
      string,
      string,
      string,
      string,
      string,
    ];
    function Harness() {
      const [open, setOpen] = useState(true);
      if (!open) return null;
      return (
        <VersusScoreCard
          result={sampleRun()}
          challenge={{
            version: 1,
            speciesIds: ids,
            roundScores: [10, 20, 30, 40, 50],
            totalScore: 150,
            handle: "Fern",
            nonce: 1,
          }}
          onInspect={() => undefined}
          onRematch={() => undefined}
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        />
      );
    }

    render(<Harness />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getAllByRole("button", { name: /close/i }).length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it("groups Field Atlas filters and updates chip aria-pressed", async () => {
    const user = userEvent.setup();
    nav.pathname = "/atlas";
    render(<AtlasView />);
    expect(screen.getByRole("group", { name: "Filter by biogeographic realm" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Filter by taxon" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Filter by earth force" })).toBeInTheDocument();

    const realmGroup = screen.getByRole("group", { name: "Filter by biogeographic realm" });
    const all = within(realmGroup).getByRole("button", { name: "All" });
    const palearctic = within(realmGroup).getByRole("button", { name: "Palearctic" });
    expect(all).toHaveAttribute("aria-pressed", "true");
    await user.click(palearctic);
    expect(palearctic).toHaveAttribute("aria-pressed", "true");
    expect(all).toHaveAttribute("aria-pressed", "false");
  });

  it("exposes progressbar semantics on Realm Mastery and the Play round tracker", async () => {
    nav.pathname = "/play";
    const { unmount } = render(<RealmMasteryCard atlas={[]} />);
    const masteryBars = screen.getAllByRole("progressbar");
    expect(masteryBars.length).toBeGreaterThanOrEqual(8);
    for (const bar of masteryBars) {
      expect(bar).toHaveAttribute("aria-valuenow");
      expect(bar).toHaveAttribute("aria-valuemax");
      expect(bar.getAttribute("aria-label")).toBeTruthy();
    }
    unmount();

    render(<PlayGame />);
    const roundBar = await screen.findByRole("progressbar", { name: /Round 1 of 5/ });
    expect(roundBar).toHaveAttribute("aria-valuenow");
    expect(roundBar).toHaveAttribute("aria-valuemax", "5");
    expect(roundBar.getAttribute("aria-label")).toBeTruthy();
  });

  it("sends empty Atlas players to Today's 5 and clears unmatched filters", async () => {
    const user = userEvent.setup();
    nav.pathname = "/atlas";
    render(<AtlasView />);
    expect(screen.getByRole("link", { name: "Play Today's 5 →" })).toHaveAttribute("href", "/play");
    expect(screen.queryByText(/Play Earth Forces to find some/)).not.toBeInTheDocument();

    await user.click(within(screen.getByRole("group", { name: "Filter by biogeographic realm" })).getByRole("button", { name: "Antarctic" }));
    await user.click(within(screen.getByRole("group", { name: "Filter by taxon" })).getByRole("button", { name: "Reptiles & Amphibians" }));
    expect(screen.getByText("No species match these filters.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.queryByText("No species match these filters.")).not.toBeInTheDocument();
    expect(within(screen.getByRole("group", { name: "Filter by biogeographic realm" })).getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("closes the mobile menu with Escape and restores focus to the menu button", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    const menu = screen.getByRole("button", { name: "Open menu" });
    await user.click(menu);
    expect(document.getElementById("mobile-primary-nav")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Close menu" }).length).toBeGreaterThan(0);
    await user.keyboard("{Escape}");
    expect(document.getElementById("mobile-primary-nav")).toBeNull();
    expect(menu).toHaveFocus();
  });

  it("shows player-facing Groups copy and empty mastery text", () => {
    nav.pathname = "/groups";
    const { unmount } = render(<GroupsView />);
    expect(screen.getByText("Groups are saved on this device for now.")).toBeInTheDocument();
    expect(screen.queryByText(/NEXT_PUBLIC_CONVEX_URL/)).not.toBeInTheDocument();
    unmount();

    render(<RealmMasteryCard atlas={[]} />);
    expect(screen.getAllByText("No plays yet").length).toBeGreaterThan(0);
    expect(screen.queryByText("avg —")).not.toBeInTheDocument();
  });

  it("defines a visible focus-visible outline and a reduced-motion override", () => {
    expect(TOKENS).toMatch(/:focus-visible/);
    expect(TOKENS).toMatch(/outline:\s*var\(--focus-ring-width\)\s+solid\s+var\(--focus-ring\)/);
    expect(TOKENS).not.toMatch(/outline:\s*none/);
    expect(TOKENS).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(TOKENS).toMatch(/transform:\s*none\s*!important/);
  });
});
