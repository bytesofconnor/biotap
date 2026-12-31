import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldSpecimenCard } from "@/components/FieldSpecimenCard";
import { PlayGame } from "@/components/PlayGame";
import { getSpecies } from "@/data";
import { PRACTICE_PACKS } from "@/content/practicePacks";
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
    <button type="button" data-testid="globe" onClick={() => onTap?.({ lng: -84, lat: 10 })}>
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
vi.mock("@/lib/birdAudio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/birdAudio")>();
  return {
    ...actual,
    playBirdsong: vi.fn(async () => ({ caption: "Field recording · Recordist (CC BY)", durationMs: 800 })),
    stopBirdsong: vi.fn(),
    syncBirdMute: vi.fn(),
  };
});
vi.mock("@/lib/sfx", () => ({
  playPinDrop: vi.fn(async () => undefined),
  playRevealCue: vi.fn(async () => undefined),
  playRoundAdvance: vi.fn(async () => undefined),
}));

describe("Birds Mode specimen visuals", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    notifyPlayerStore();
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 1280 });
  });

  it("shows the toucan model, photo toggle, and Play Call without a photo-hint penalty", async () => {
    const user = userEvent.setup();
    render(<PlayGame modeParam="birds" dateParam="2026-12-24" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Keel-billed Toucan" })).toBeInTheDocument();
    expect(screen.getByTestId("specimen-3d-canvas")).toBeInTheDocument();
    expect(screen.getByTestId("specimen-view-toggle")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3D" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Photo" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("play-call-button")).toBeInTheDocument();
    expect(screen.getByTestId("birds-listen-player")).toBeInTheDocument();
    expect(screen.queryByText("Listen, then place the singer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Photo Hint/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hints" }));
    expect(screen.getByTestId("hint-panel")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Photo Hint/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Habitat hint/ })).toBeInTheDocument();

    await user.click(screen.getByTestId("globe"));
    await waitFor(() => {
      const session = JSON.parse(window.localStorage.getItem("biotap:v1:playSession") ?? "{}") as {
        guesses?: Array<{ usedPhotoHint?: boolean }>;
      };
      expect(session.guesses?.[0]?.usedPhotoHint).toBe(false);
    });
  });

  it("keeps Birdsong Masters listen-first, with photo as a scored hint", async () => {
    const user = userEvent.setup();
    expect(PRACTICE_PACKS.filter((pack) => pack.audioFirst).map((pack) => pack.slug)).toEqual(["birdsong-masters"]);

    render(<PlayGame packParam="birdsong-masters" dateParam="2026-12-24" />);
    expect(await screen.findByText("Listen, then place the singer")).toBeInTheDocument();
    expect(screen.queryByTestId("specimen-3d-canvas")).not.toBeInTheDocument();
    expect(screen.queryByTestId("birds-listen-player")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Photo Hint (−15 pts)" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Photo Hint (−15 pts)" }));
    expect(screen.queryByText("Listen, then place the singer")).not.toBeInTheDocument();
    expect(screen.getByTestId("play-call-button")).toBeInTheDocument();
  });
});

describe("Birds Mode photo-only specimen card", () => {
  it("shows the photo and compact call player when no 3D model is registered", () => {
    const species = getSpecies("kagu");
    expect(species.media.model3dUrl).toBeUndefined();
    render(
      <FieldSpecimenCard
        species={species}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
        canPlayCall
        onPlayCall={() => undefined}
        listenAlong
      />,
    );
    expect(screen.queryByTestId("specimen-view-toggle")).not.toBeInTheDocument();
    expect(screen.getByTestId("specimen-cutout-plate")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: new RegExp(`inspect.*${species.commonName} field plate`, "i") })).toBeInTheDocument();
    expect(screen.getByTestId("specimen-photo-credit")).toHaveTextContent(species.media.photoCredit);
    expect(screen.getByTestId("play-call-button")).toBeInTheDocument();
    expect(screen.getByTestId("birds-listen-player")).toBeInTheDocument();
    expect(screen.queryByText("Listen, then place the singer")).not.toBeInTheDocument();
  });
});
