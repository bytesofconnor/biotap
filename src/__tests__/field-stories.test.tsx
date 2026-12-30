import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeHub } from "@/components/HomeHub";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { todayIso } from "@/domain/daily";
import { selectDailyFieldStories } from "@/domain/stories";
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

function todayStorySpecies() {
  return selectDailyFieldStories(SPECIES_CATALOG, todayIso());
}

function seedCompletedDaily() {
  const date = todayIso();
  const storySpecies = todayStorySpecies();
  window.localStorage.setItem(
    "biotap:v1:runs",
    JSON.stringify([
      {
        id: "field-stories-run",
        date,
        mode: "daily",
        puzzleNumber: 361,
        guesses: storySpecies.map((species) => ({
          speciesId: species.id,
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 120,
          insideRange: true,
          tappedRealm: "Nearctic",
          baseScore: 80,
          multiplier: 1,
          points: 80,
          percent: 80,
        })),
        totalScore: 400,
        maxScore: 1000,
        perfects: 0,
        completedAt: `${date}T12:00:00.000Z`,
      },
    ]),
  );
  notifyPlayerStore();
}

describe("Today's Field Stories", () => {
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

  it("keeps locked stories in a featured lead plus 2x2 without leaking photos", () => {
    render(<HomeHub />);
    const section = screen.getByTestId("field-stories");
    const featured = screen.getByTestId("field-story-featured");
    const cards = screen.getAllByTestId("field-story-card");

    expect(section.querySelector("h2")?.textContent).toBe("Today's Field Stories");
    expect(screen.getByText("Locked until you finish today's Daily 5")).toBeInTheDocument();
    expect(featured.className).toMatch(/col-span-2/);
    expect(featured.className).toMatch(/md:col-span-1/);
    expect(section.querySelector(".grid")?.className).toMatch(/md:grid-cols-5/);
    expect(cards).toHaveLength(4);
    expect(section.querySelectorAll("img")).toHaveLength(0);
    expect(featured).toHaveAttribute(
      "aria-label",
      expect.stringMatching(/^Locked field story 1:/),
    );
    expect(screen.getByText("Finish Daily 5 to unlock →")).toBeInTheDocument();
  });

  it("reveals full-bleed cover photos and a featured lead after Daily 5", () => {
    seedCompletedDaily();
    render(<HomeHub />);

    const stories = todayStorySpecies();
    const featuredSpecies = getSpecies(stories[0]!.id);
    const secondSpecies = getSpecies(stories[1]!.id);
    const lastSpecies = getSpecies(stories[4]!.id);
    const featured = screen.getByRole("link", { name: new RegExp(`Open ${featuredSpecies.commonName} field story`) });
    const second = screen.getByRole("link", { name: new RegExp(`Open ${secondSpecies.commonName} field story`) });
    const last = screen.getByRole("link", { name: new RegExp(`Open ${lastSpecies.commonName} field story`) });
    const photos = screen.getByTestId("field-stories").querySelectorAll("img[data-photo-fit]");

    expect(featured.className).toMatch(/cursor-pointer/);
    expect(featured.className).toMatch(/col-span-2/);
    expect(featured).toHaveAttribute("href", `/atlas?species=${featuredSpecies.id}`);
    expect(second.className).toMatch(/cursor-pointer/);
    expect(last).toHaveAttribute("href", `/atlas?species=${lastSpecies.id}`);
    expect(photos).toHaveLength(5);
    for (const photo of photos) {
      expect(photo).toHaveAttribute("data-photo-fit", "cover");
      expect(photo.className).toMatch(/object-cover/);
      expect(photo.className).not.toMatch(/object-contain/);
    }
    expect(screen.queryByText("Finish Daily 5 to unlock →")).not.toBeInTheDocument();
    expect(screen.getByText("Unlocked — tap a story")).toBeInTheDocument();
  });
});
