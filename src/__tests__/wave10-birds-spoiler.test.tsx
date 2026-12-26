import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlayGame } from "@/components/PlayGame";
import { getVerifiedBirdAudio } from "@/data/verifiedBirdAudio";
import { notifyPlayerStore } from "@/lib/player-store";

const nav = vi.hoisted(() => ({
  pathname: "/play",
  search: "mode=birds",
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
    <button type="button" data-testid="globe" onClick={() => onTap?.({ lng: 170, lat: -43 })}>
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
  playBirdsong: vi.fn(async () => ({
    caption: getVerifiedBirdAudio("wrybill")?.creditLine ?? "",
    attributionUrl: getVerifiedBirdAudio("wrybill")?.attributionUrl ?? null,
    durationMs: 1200,
  })),
  stopBirdsong: vi.fn(),
  syncBirdMute: vi.fn(),
}));
vi.mock("@/lib/sfx", () => ({
  playPinDrop: vi.fn(async () => undefined),
  playRevealCue: vi.fn(async () => undefined),
  playRoundAdvance: vi.fn(async () => undefined),
}));

describe("Birds Mode credit spoiler", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    notifyPlayerStore();
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1280 });
  });

  it("never leaks the recording location before the guess is submitted", async () => {
    const user = userEvent.setup();
    render(<PlayGame modeParam="birds" />);
    expect(screen.queryByText("Listen, then place the singer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Photo Hint/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Play Call" }));
    const masked = await screen.findByText(/Field recording ·/);
    expect(masked.textContent).not.toContain("New Zealand");
    expect(masked.getAttribute("title") ?? "").not.toContain("New Zealand");
    expect(masked.getAttribute("aria-label") ?? "").not.toContain("New Zealand");
    expect(document.body.textContent).not.toContain("Manawatū");
    expect(screen.getByRole("button", { name: "Hints" })).toBeInTheDocument();

    await user.click(screen.getByTestId("globe"));
    await user.click(await screen.findByTestId("why-here-skip"));
    expect(await screen.findByText(/Manawatū Estuary, Foxton Beach, New Zealand/)).toBeInTheDocument();
  });
});
