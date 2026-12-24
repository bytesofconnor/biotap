import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlayGame } from "@/components/PlayGame";
import { notifyPlayerStore } from "@/lib/player-store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/play",
  useSearchParams: () => new URLSearchParams(),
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
    <button type="button" data-testid="globe" onClick={() => onTap?.({ lng: -90, lat: 0 })}>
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

describe("Wave 12 responsive HUD", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 390 });
  });

  it("keeps the warm-up H1 to the species name and parks controls in the mobile dock", async () => {
    const user = userEvent.setup();
    render(<PlayGame />);
    await user.click(await screen.findByRole("button", { name: "Start warm-up" }));
    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Galápagos Marine Iguana");
    expect(heading.textContent).not.toMatch(/Warm-up: Find/);
    expect(screen.getAllByText("WARM-UP · 1/1").length).toBeGreaterThan(0);
    expect(screen.getByTestId("play-top-hud")).toBeInTheDocument();
    await user.click(screen.getByTestId("place-pin-cta"));
    expect(screen.getByTestId("hud-pill-bar")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "MUTE" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Sound" })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Hints" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Globe settings" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Latitude" })).not.toBeInTheDocument();
    });
  });
});
