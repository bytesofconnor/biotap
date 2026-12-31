import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AtlasView } from "@/components/AtlasView";
import { ProfileView } from "@/components/ProfileView";
import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG } from "@/data";
import { notifyPlayerStore } from "@/lib/player-store";

const nav = vi.hoisted(() => ({
  pathname: "/profile",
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
  GlobeCanvas: () => <div data-testid="globe">globe</div>,
}));

describe("Wave 20 profile and atlas chrome", () => {
  beforeEach(() => {
    nav.pathname = "/profile";
    nav.search = "";
    window.localStorage.clear();
    notifyPlayerStore();
  });

  it("renders an honest empty Naturalist Profile", () => {
    render(<ProfileView />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Naturalist");
    expect(screen.getByRole("button", { name: "Edit Field Dossier" })).toBeInTheDocument();
    expect(screen.getAllByText("Trail Scribe").length).toBeGreaterThan(0);
    expect(screen.getByText("Career rank progress")).toBeInTheDocument();
    expect(screen.getByText("Recent Daily Scores")).toBeInTheDocument();
    expect(screen.getAllByText("No plays yet").length).toBeGreaterThan(0);
    expect(screen.getAllByText(`0/${SPECIES_CATALOG.length}`).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Copy Summary" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Next frontier|Practice / }).length).toBeGreaterThan(0);
  });

  it("shows populated profile metrics from local runs", () => {
    const species = SPECIES_CATALOG[0]!;
    window.localStorage.setItem(
      "biotap:v1:runs",
      JSON.stringify([
        {
          id: "daily-1",
          date: "2026-12-22",
          mode: "daily",
          puzzleNumber: 356,
          guesses: [
            {
              speciesId: species.id,
              tap: { lng: 0, lat: 0 },
              usedPhotoHint: false,
              distanceKm: 40,
              insideRange: false,
              tappedRealm: species.realm,
              baseScore: 92,
              multiplier: 1,
              points: 92,
              percent: 92,
            },
          ],
          totalScore: 812,
          maxScore: 1000,
          perfects: 0,
          completedAt: "2026-12-22T12:00:00.000Z",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: species.id,
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 92,
          bestPoints: 92,
          timesSeen: 1,
          lastMode: "daily",
        },
      ]),
    );
    window.localStorage.setItem(
      "biotap:v1:stats",
      JSON.stringify({
        streak: { current: 3, best: 5, lastCompletedDate: "2026-12-22" },
        totalRuns: 1,
        totalPerfects: 0,
        bestDailyScore: 812,
        birdsRuns: 0,
      }),
    );
    notifyPlayerStore();
    render(<ProfileView />);
    expect(screen.getAllByText("812").length).toBeGreaterThan(0);
    expect(screen.getAllByText(`1/${SPECIES_CATALOG.length}`).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/40 km/).length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: /Recent daily scores/ })).toBeInTheDocument();
    expect(screen.getByText("Daily 5 score")).toBeInTheDocument();
  });

  it("lets the player edit a locally persisted display name", async () => {
    const user = userEvent.setup();
    render(<ProfileView />);
    await user.click(screen.getByRole("button", { name: "Edit Field Dossier" }));
    const input = screen.getByLabelText("Display name");
    await user.clear(input);
    await user.type(input, "Ridge Walker");
    await user.click(screen.getByRole("button", { name: "Save Field Dossier" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ridge Walker");
    expect(window.localStorage.getItem("biotap:v1:displayName")).toBe("Ridge Walker");
  });

  it("cancels an in-progress display name edit", async () => {
    const user = userEvent.setup();
    render(<ProfileView />);
    await user.click(screen.getByRole("button", { name: "Edit Field Dossier" }));
    const input = screen.getByLabelText("Display name");
    await user.clear(input);
    await user.type(input, "Should Not Save");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Naturalist");
    expect(window.localStorage.getItem("biotap:v1:displayName")).toBeNull();
  });

  it("uses a hamburger menu button and compact Play pill labels", () => {
    render(<TopNav />);
    expect(screen.getByRole("button", { name: "Open menu" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Menu" })).not.toBeInTheDocument();
    expect(screen.getByTestId("header-play")).toHaveTextContent("Play");
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
  });

  it("keeps atlas layer controls below the globe and uses a compact close button", async () => {
    const user = userEvent.setup();
    nav.pathname = "/atlas";
    nav.search = "species=snow-leopard";
    render(<AtlasView />);
    expect(screen.getByTestId("atlas-globe-controls")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Biogeographic Realms" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Earth Forces" })).toBeInTheDocument();
    expect(screen.queryByTestId("atlas-globe-key")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Key/ }));
    expect(screen.getByTestId("atlas-globe-key")).toBeInTheDocument();
    const close = await screen.findByTestId("atlas-species-close");
    expect(close).toHaveAttribute("aria-label", "Close");
    expect(close.className).toMatch(/shrink-0/);
    expect(close.className).toMatch(/self-start/);
  });
});
