import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeHub } from "@/components/HomeHub";
import { WhyPage } from "@/components/why/WhyPage";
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

describe("Why Life Lives Where It Does", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
    vi.stubGlobal(
      "scrollTo",
      vi.fn(),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        json: async () => ({ live: false, avgScore: null, totalPlayers: 0, percentile: null }),
      })),
    );
  });

  it("renders the editorial sections, maker note, and next-step links", () => {
    render(<WhyPage />);
    expect(screen.getByRole("heading", { level: 1, name: /Why does life live where it does/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Four moments that make the map click/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /You do not need a lab coat to begin/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /A long story, still unfolding/i })).toBeInTheDocument();
    expect(screen.getByText("— Connor")).toBeInTheDocument();
    const essay = screen.getByRole("link", { name: /March 2025 essay/i });
    expect(essay).toHaveAttribute("href", "https://bytesofconnor.online/biodiversity.html");
    expect(essay).toHaveAttribute("target", "_blank");
    expect(essay).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: /Play Today's Daily 5/i })).toHaveAttribute("href", "/play");
    expect(screen.getByRole("link", { name: /Explore the Field Atlas/i })).toHaveAttribute("href", "/atlas");
    expect(screen.getByRole("link", { name: /Try the Bio-Scanner/i })).toHaveAttribute("href", "/scan");
    expect(window.scrollTo).toHaveBeenCalled();
    expect(screen.getByTestId("why-page")).toBeInTheDocument();
  });

  it("lets a reader switch living-puzzle moments and tactile details", async () => {
    const user = userEvent.setup();
    render(<WhyPage />);
    const panel = screen.getByTestId("why-puzzle-panel");
    expect(within(panel).getByRole("heading", { name: /lemurs live only on Madagascar/i })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Wallace Line/i }));
    expect(within(panel).getByRole("heading", { name: /two sides of a strait/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Ice-age seas/i }));
    expect(screen.getByRole("button", { name: /Ice-age seas/i })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("tab", { name: /Rainforest hectare/i }));
    expect(within(panel).getByRole("heading", { name: /rainforest hectare/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /temperate forest stand/i }));
    expect(screen.getByRole("img", { name: /temperate forest stand/i })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Islands in the sky/i }));
    expect(screen.getByLabelText(/Climb the slope/i)).toBeInTheDocument();
  });

  it("offers a quiet home invitation into /why", () => {
    render(<HomeHub />);
    expect(screen.getByTestId("home-why-invite")).toHaveAttribute("href", "/why");
    expect(screen.getByRole("link", { name: /Why Life Lives Here/i })).toHaveAttribute("href", "/why");
  });
});
