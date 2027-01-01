import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeHub } from "@/components/HomeHub";
import { biotapManifest } from "@/lib/pwa";
import { biotapShareMetadata, ogImagePath, parseOgSearchParams } from "@/lib/og";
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

describe("Wave 9 launch polish", () => {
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

  it("hides synthetic GLOBAL AVG 657 until live Convex dailyStats exist", async () => {
    render(<HomeHub />);
    expect(screen.queryByText("GLOBAL AVG")).not.toBeInTheDocument();
    expect(screen.queryByText("657")).not.toBeInTheDocument();
    expect(screen.getByTestId("home-guest-progress")).toBeInTheDocument();
    expect(document.querySelector('.ds-row[data-cta-route="/cousins"] .ds-row-cta')).toHaveTextContent("Play face-off →");
    expect(screen.queryByText("Play today's 5 →")).not.toBeInTheDocument();
    expect(screen.queryByText("BEST")).not.toBeInTheDocument();
    expect(screen.queryByText("BEST DAILY")).not.toBeInTheDocument();
    expect(screen.queryByText("SPECIES FOUND")).not.toBeInTheDocument();
    expect(screen.queryByText("TODAY'S 5 ROUNDS")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Groups/ }).some((link) => link.getAttribute("href") === "/groups")).toBe(
      true,
    );
  });

  it("keeps Practice Packs cards equal-height with the status line pinned to the bottom", () => {
    render(<HomeHub />);
    const cards = document.querySelectorAll("[data-pack-card]");
    expect(cards.length).toBe(9);
    for (const card of cards) {
      expect(card.className).toMatch(/h-full/);
      expect(card.className).toMatch(/flex-col/);
      const status = card.querySelector("p.mt-auto");
      expect(status?.textContent).toMatch(/Not played yet|Best |More species coming soon/);
    }
    expect(screen.getByRole("heading", { name: "Wallace's Line & Australasia" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Alpine & Polar Refugia" })).toBeInTheDocument();
  });

  it("exposes a Wallacea PWA manifest and OG preview helpers", () => {
    const manifest = biotapManifest();
    expect(manifest.name).toBe("Wallacea");
    expect(manifest.theme_color).toBe("#09120e");
    expect(manifest.background_color).toBe("#09120e");
    expect(manifest.start_url).toBe("/play");
    expect(manifest.shortcuts?.[0]?.url).toBe("/play");
    expect(manifest.icons.some((icon) => icon.src === "/icons/icon-192.png")).toBe(true);
    expect(manifest.icons.some((icon) => icon.src === "/icons/icon-512.png")).toBe(true);
    expect(manifest.icons.some((icon) => icon.src === "/icons/icon-512-maskable.png" && icon.purpose === "maskable")).toBe(true);
    expect(manifest.icons.some((icon) => icon.src === "/wallacea-mark.svg")).toBe(true);

    const preview = parseOgSearchParams(new URLSearchParams("kind=daily&n=356"));
    expect(preview.title).toBe("Wallacea Daily #356");
    expect(ogImagePath({ kind: "versus", score: 812 })).toBe("/api/og?kind=versus&score=812");
    const meta = biotapShareMetadata({
      title: "Wallacea Versus",
      description: "Challenge a friend",
      path: "/versus",
      imagePath: "/api/og?kind=versus",
    });
    expect(meta.openGraph.images[0]?.url).toBe("/api/og?kind=versus");
    expect(meta.twitter.card).toBe("summary_large_image");
  });
});
