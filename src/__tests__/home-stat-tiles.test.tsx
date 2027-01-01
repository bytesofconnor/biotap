import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeHub } from "@/components/HomeHub";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { buildDailyPuzzle, todayIso } from "@/domain/daily";
import { notifyPlayerStore } from "@/lib/player-store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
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

vi.mock("@/components/art/LazyHeroGlobe", () => ({
  LazyHeroGlobe: () => <div>hero globe</div>,
}));

function seedPopulatedHome() {
  const date = todayIso();
  const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
  window.localStorage.setItem(
    "biotap:v1:stats",
    JSON.stringify({
      streak: { current: 18, best: 18, lastCompletedDate: date },
      totalRuns: 24,
      totalPerfects: 11,
      bestDailyScore: 869,
      birdsRuns: 0,
    }),
  );
  window.localStorage.setItem(
    "biotap:v1:runs",
    JSON.stringify([
      {
        id: "home-stat-tiles-run",
        date,
        mode: "daily",
        puzzleNumber: puzzle.puzzleNumber,
        guesses: puzzle.rounds.map((round, index) => ({
          speciesId: round.speciesId,
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 40,
          insideRange: true,
          tappedRealm: "Nearctic",
          baseScore: 90 - index,
          multiplier: 1,
          points: 90 - index,
          percent: 90 - index,
        })),
        totalScore: 812,
        maxScore: 1000,
        perfects: 2,
        completedAt: `${date}T12:00:00.000Z`,
      },
    ]),
  );
  notifyPlayerStore();
}

describe("Home stat tiles and species performance", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        json: async () => ({ live: false, avgScore: null, totalPlayers: 0, percentile: null }),
      })),
    );
  });

  it("uses short single-line stat labels once scores exist", () => {
    seedPopulatedHome();
    render(<HomeHub />);

    const labels = [...document.querySelectorAll(".home-stats .ds-stat-label")].map((node) => node.textContent);
    expect(labels).toEqual(["STREAK", "SCORE", "BEST", "PERFECTS"]);
    expect(screen.queryByText("BEST DAILY")).not.toBeInTheDocument();
    expect(screen.queryByText("GLOBAL AVG")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Best daily: 869")).toBeInTheDocument();
  });

  it("puts each species name and score on one compact row", () => {
    seedPopulatedHome();
    render(<HomeHub />);

    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, todayIso(), "daily");
    const rows = [...document.querySelectorAll("[data-testid='home-species-performance'] .home-species-perf-row")];
    expect(rows).toHaveLength(5);
    expect(screen.queryByText(/Your score:/)).not.toBeInTheDocument();

    rows.forEach((row, index) => {
      const name = row.querySelector("strong");
      const score = row.querySelector(".tnum");
      const species = getSpecies(puzzle.rounds[index]!.speciesId);
      expect(name?.textContent).toBe(`${index + 1}: ${species.commonName}`);
      expect(score?.textContent).toBe(String(90 - index));
      expect(row.firstElementChild).toBe(name);
      expect(row.lastElementChild).toBe(score);
    });
  });
});
