import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldSpecimenCard } from "@/components/FieldSpecimenCard";
import { PlayGame } from "@/components/PlayGame";
import { SpecimenInspectStage } from "@/components/specimen/SpecimenInspectStage";
import { getSpecies } from "@/data";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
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
    <button type="button" data-testid="globe" className="globe-root" onClick={() => onTap?.({ lng: -90, lat: 0 })}>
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

describe("mobile play specimen card", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    notifyPlayerStore();
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 390 });
  });

  it("renders the full specimen clue without ellipsis truncation", () => {
    const species = getSpecies("african-grey-parrot");
    render(
      <FieldSpecimenCard
        species={species}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="mobile"
      />,
    );
    const clue = screen.getByTestId("specimen-clue");
    expect(clue).toHaveTextContent("Grey parrot famous for mimicking speech");
    expect(clue.className).not.toMatch(/truncate|line-clamp-1/);
  });

  it("defaults a registered 3D species to the model and keeps the 3D/Photo segments equal", async () => {
    const user = userEvent.setup();
    const species = getSpecies("african-grey-parrot");
    render(
      <FieldSpecimenCard
        species={species}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
      />,
    );
    expect(screen.getByTestId("specimen-3d-canvas")).toBeInTheDocument();
    const toggle = screen.getByTestId("specimen-view-toggle");
    const modelButton = screen.getByRole("button", { name: "3D" });
    const photoButton = screen.getByRole("button", { name: "Photo" });
    expect(modelButton).toHaveAttribute("aria-pressed", "true");
    expect(photoButton).toHaveAttribute("aria-pressed", "false");
    expect(toggle.className).toMatch(/grid-cols-2/);
    expect(modelButton.className).toMatch(/w-full/);
    expect(photoButton.className).toMatch(/w-full/);
    expect(modelButton.className).toMatch(/min-h-11/);
    expect(photoButton.className).toMatch(/min-h-11/);

    await user.click(photoButton);
    expect(screen.queryByTestId("specimen-3d-canvas")).not.toBeInTheDocument();
    expect(photoButton).toHaveAttribute("aria-pressed", "true");
  });

  it("defaults a cutout species to the field plate and hides the redundant Photo toggle", () => {
    const species = getSpecies("kagu");
    expect(species.media.model3dUrl).toBeUndefined();
    expect(species.media.cutoutUrl).toBe("/cutouts/kagu.webp");
    render(
      <FieldSpecimenCard
        species={species}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
      />,
    );
    expect(screen.getByTestId("specimen-cutout-plate")).toBeInTheDocument();
    expect(screen.queryByTestId("specimen-view-toggle")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Plate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Photo" })).not.toBeInTheDocument();
    expect(screen.getByTestId("specimen-photo-credit")).toHaveTextContent(species.media.photoCredit);
  });

  it("keeps the expanded cutout inspect stage plate-only with a visible photo credit", () => {
    const species = getSpecies("hoatzin");
    render(<SpecimenInspectStage species={species} />);
    expect(screen.getByTestId("specimen-cutout-plate")).toBeInTheDocument();
    expect(screen.queryByTestId("specimen-view-toggle")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Plate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Photo" })).not.toBeInTheDocument();
    expect(screen.getByTestId("specimen-photo-credit")).toHaveTextContent(species.media.photoCredit);
  });

  it("resets to 3D when the species changes after Photo was selected", async () => {
    const user = userEvent.setup();
    const parrot = getSpecies("african-grey-parrot");
    const shoebill = getSpecies("shoebill");
    const { rerender } = render(
      <FieldSpecimenCard
        species={parrot}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Photo" }));
    expect(screen.getByRole("button", { name: "Photo" })).toHaveAttribute("aria-pressed", "true");

    rerender(
      <FieldSpecimenCard
        species={shoebill}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
      />,
    );
    expect(screen.getByRole("button", { name: "3D" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("specimen-3d-canvas")).toBeInTheDocument();
    expect(SPECIMEN_MODELS.shoebill?.file).toBe("shoebill.48c79813.glb");
  });

  it("shows Field Specs on the dossier and hides geographic binomials pre-guess", () => {
    const whale = getSpecies("whale-shark");
    const { rerender } = render(
      <FieldSpecimenCard
        species={whale}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
      />,
    );
    expect(screen.getByTestId("specimen-field-specs")).toHaveTextContent(/Range/i);
    expect(screen.getByTestId("specimen-field-specs")).toHaveTextContent(/Earth Force/i);
    expect(screen.getByTestId("specimen-field-specs")).toHaveTextContent(/Elevation/i);
    expect(screen.getByTestId("specimen-binomial")).toHaveTextContent(whale.binomial);

    const komodo = getSpecies("komodo-dragon");
    rerender(
      <FieldSpecimenCard
        species={komodo}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
        revealed={false}
      />,
    );
    expect(screen.queryByTestId("specimen-binomial")).not.toBeInTheDocument();
    expect(screen.queryByText(/komodoensis/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("specimen-field-specs")).toBeInTheDocument();

    rerender(
      <FieldSpecimenCard
        species={komodo}
        showPhoto
        playingSong={false}
        onInspectPhoto={() => undefined}
        variant="dock"
        hideTitle
        layout="dossier"
        revealed
      />,
    );
    expect(screen.getByTestId("specimen-binomial")).toHaveTextContent(komodo.binomial);
  });

  it("starts on the full-screen species dossier and opens the globe from Place Pin", async () => {
    const user = userEvent.setup();
    render(<PlayGame />);
    expect(await screen.findByTestId("mobile-species-dossier")).toBeInTheDocument();
    expect(screen.getByTestId("specimen-clue").textContent).toBeTruthy();
    expect(screen.queryByText("Marine & Plant")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sound" })).not.toBeInTheDocument();
    expect(screen.getByTestId("play-globe-stage")).not.toBeVisible();
    await user.click(screen.getByTestId("place-pin-cta"));
    expect(await screen.findByTestId("globe")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-species-pill")).toBeInTheDocument();
    await user.click(screen.getByTestId("mobile-species-pill"));
    expect(await screen.findByTestId("mobile-species-dossier")).toBeInTheDocument();
  });

  it("restores a completed Daily 5 instead of restarting at round 1", async () => {
    const { buildDailyPuzzle, todayIso } = await import("@/domain/daily");
    const { SPECIES_CATALOG } = await import("@/data");
    const date = todayIso();
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-done",
          date,
          mode: "daily",
          puzzleNumber: puzzle.puzzleNumber,
          guesses: puzzle.rounds.map((round) => ({
            speciesId: round.speciesId,
            tap: { lng: 0, lat: 0 },
            usedPhotoHint: false,
            distanceKm: 100,
            insideRange: false,
            tappedRealm: null,
            baseScore: 80,
            multiplier: round.multiplier,
            points: 80,
            percent: 80,
          })),
          totalScore: 640,
          maxScore: 1000,
          perfects: 0,
          completedAt: new Date().toISOString(),
        },
      ]),
    );
    notifyPlayerStore();
    render(<PlayGame />);
    expect(await screen.findByText("DAILY SCORE CARD")).toBeInTheDocument();
    expect(screen.getByText("640")).toBeInTheDocument();
    expect(screen.queryByTestId("place-pin-cta")).not.toBeInTheDocument();
  });

  it("closes a completed Daily scorecard in place and can reopen it", async () => {
    const user = userEvent.setup();
    const { buildDailyPuzzle, todayIso } = await import("@/domain/daily");
    const { SPECIES_CATALOG } = await import("@/data");
    const date = todayIso();
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-done",
          date,
          mode: "daily",
          puzzleNumber: puzzle.puzzleNumber,
          guesses: puzzle.rounds.map((round) => ({
            speciesId: round.speciesId,
            tap: { lng: 0, lat: 0 },
            usedPhotoHint: false,
            distanceKm: 100,
            insideRange: false,
            tappedRealm: null,
            baseScore: 80,
            multiplier: round.multiplier,
            points: 80,
            percent: 80,
          })),
          totalScore: 640,
          maxScore: 1000,
          perfects: 0,
          completedAt: new Date().toISOString(),
        },
      ]),
    );
    notifyPlayerStore();
    render(<PlayGame />);
    expect(await screen.findByText("DAILY SCORE CARD")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close Daily Score Card" }));
    expect(screen.queryByText("DAILY SCORE CARD")).not.toBeInTheDocument();
    expect(screen.getByTestId("completed-run-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("place-pin-cta")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("view-score-card"));
    expect(await screen.findByText("DAILY SCORE CARD")).toBeInTheDocument();
    expect(screen.getByText("640")).toBeInTheDocument();
  });

  it("starts a fresh Daily 5 when an in-progress save still names a pre-switch species", async () => {
    const { todayIso, buildDailyPuzzle } = await import("@/domain/daily");
    const { SPECIES_CATALOG } = await import("@/data");
    const date = todayIso();
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
    const round1 = getSpecies(puzzle.rounds[0]!.speciesId);
    const stale = SPECIES_CATALOG.find(
      (species) =>
        !SPECIMEN_MODELS[species.id] && !puzzle.rounds.some((round) => round.speciesId === species.id),
    )!;
    window.localStorage.setItem(
      "biotap:v1:playSession",
      JSON.stringify({
        date,
        mode: "daily",
        roundIndex: 0,
        guesses: [
          {
            speciesId: stale.id,
            tap: { lng: 120, lat: 10 },
            usedPhotoHint: false,
            distanceKm: 40,
            insideRange: true,
            tappedRealm: "Oceanic",
            baseScore: 90,
            multiplier: 1,
            points: 90,
            percent: 90,
          },
        ],
        pending: null,
        revealed: true,
        photoHint: false,
        deductionHints: 0,
        mobilePhase: "globe",
        runStarted: true,
      }),
    );
    notifyPlayerStore();
    render(<PlayGame />);
    expect(await screen.findByTestId("mobile-species-dossier")).toBeInTheDocument();
    expect(screen.queryByText(stale.commonName)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: round1.commonName })).toBeInTheDocument();
    expect(screen.getByTestId("place-pin-cta")).toBeInTheDocument();
  });

  it("keeps a completed pre-switch Daily summary instead of restarting the new puzzle", async () => {
    const { todayIso, puzzleNumberForDate } = await import("@/domain/daily");
    const date = todayIso();
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "legacy-daily-done",
          date,
          mode: "daily",
          puzzleNumber: puzzleNumberForDate(date),
          guesses: ["whale-shark", "california-condor", "hoatzin", "keel-billed-toucan", "andean-cock-of-the-rock"].map(
            (speciesId, index) => ({
              speciesId,
              tap: { lng: 0, lat: 0 },
              usedPhotoHint: false,
              distanceKm: 100,
              insideRange: false,
              tappedRealm: null,
              baseScore: 80,
              multiplier: index + 1,
              points: 80,
              percent: 80,
            }),
          ),
          totalScore: 640,
          maxScore: 1000,
          perfects: 0,
          completedAt: new Date().toISOString(),
        },
      ]),
    );
    notifyPlayerStore();
    render(<PlayGame />);
    expect(await screen.findByText("DAILY SCORE CARD")).toBeInTheDocument();
    expect(screen.getByText("640")).toBeInTheDocument();
    expect(screen.getByText("Whale Shark")).toBeInTheDocument();
    expect(screen.queryByTestId("place-pin-cta")).not.toBeInTheDocument();
  });
});
