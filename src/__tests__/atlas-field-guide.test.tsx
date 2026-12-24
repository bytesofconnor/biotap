import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AtlasView } from "@/components/AtlasView";
import { notifyPlayerStore } from "@/lib/player-store";

const nav = vi.hoisted(() => ({
  pathname: "/atlas",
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
  GlobeCanvas: ({ atlasFrameKey }: { atlasFrameKey?: number }) => (
    <div data-testid="globe" data-frame-key={atlasFrameKey ?? 0}>
      globe
    </div>
  ),
}));

describe("Atlas field guide explainers", () => {
  beforeEach(() => {
    nav.pathname = "/atlas";
    nav.search = "";
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    notifyPlayerStore();
  });

  it("gives info buttons, chips, and Learn more a pointer cursor and 44px hit area", async () => {
    const user = userEvent.setup();
    render(<AtlasView />);

    for (const name of ["Open realm guide", "Open taxon guide", "Open force guide"]) {
      const info = screen.getByRole("button", { name });
      expect(info).toHaveClass("cursor-pointer");
      expect(info.className).toMatch(/h-11/);
      expect(info.className).toMatch(/w-11/);
    }

    const realmGroup = screen.getByRole("group", { name: "Filter by biogeographic realm" });
    const australasian = within(realmGroup).getByRole("button", { name: "Australasian" });
    expect(australasian).toHaveClass("cursor-pointer");
    expect(australasian.className).toMatch(/min-h-11/);
    await user.click(australasian);

    const strip = screen.getByTestId("atlas-active-strip");
    expect(strip).toHaveTextContent("Australasian: Australia, New Guinea, Wallacea, and New Zealand.");
    const learn = within(strip).getByRole("button", { name: /Learn more about Australasian/ });
    expect(learn).toHaveClass("cursor-pointer");
    expect(learn.className).toMatch(/min-h-11/);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the Field Guide, filters from a card, and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<AtlasView />);
    const opener = screen.getByRole("button", { name: "Open realm guide" });
    opener.focus();
    await user.click(opener);

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", { name: "Realm" })).toBeInTheDocument();
    expect(screen.getByText(/big life regions/i)).toBeInTheDocument();
    expect(screen.getByTestId("atlas-guide-card-Oceanic")).toHaveTextContent("Blue Whale");
    expect(screen.getByTestId("atlas-guide-back")).toHaveClass("cursor-pointer");
    expect(screen.getByTestId("atlas-guide-filter-Australasian")).toHaveClass("cursor-pointer");

    await user.click(screen.getByTestId("atlas-guide-filter-Australasian"));
    expect(
      within(screen.getByRole("group", { name: "Filter by biogeographic realm" })).getByRole("button", {
        name: "Australasian",
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(opener).toHaveFocus();
    });
  });

  it("highlights the active force card and toggles filtering off", async () => {
    const user = userEvent.setup();
    render(<AtlasView />);
    const forceGroup = screen.getByRole("group", { name: "Filter by earth force" });
    await user.click(within(forceGroup).getByRole("button", { name: /Deep Trench/ }));
    await user.click(screen.getByRole("button", { name: /Learn more about Deep Trench/ }));

    const card = screen.getByTestId("atlas-guide-card-deep-trench");
    expect(card).toHaveTextContent(/Wallace/);
    expect(card).toHaveTextContent("Komodo Dragon");
    expect(screen.getByTestId("atlas-guide-filter-deep-trench")).toHaveTextContent("✓ Filtering");

    await user.click(screen.getByTestId("atlas-guide-filter-deep-trench"));
    expect(within(forceGroup).getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  });

  it("closes with Escape and does not frame the globe when a chip is tapped", async () => {
    const user = userEvent.setup();
    render(<AtlasView />);
    expect(screen.getByTestId("globe")).toHaveAttribute("data-frame-key", "0");
    await user.click(screen.getByRole("button", { name: "Open taxon guide" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByTestId("atlas-guide-card-Marine & Plants")).toHaveTextContent("Leopard Seal");
    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Open taxon guide" })).toHaveFocus();
    });
    expect(screen.getByTestId("globe")).toHaveAttribute("data-frame-key", "0");
    expect(screen.queryByTestId("atlas-jump-pill")).not.toBeInTheDocument();
  });
});
