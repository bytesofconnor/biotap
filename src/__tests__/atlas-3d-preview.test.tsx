import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AtlasView } from "@/components/AtlasView";
import { getSpecies } from "@/data";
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
  GlobeCanvas: () => <div data-testid="globe">globe</div>,
}));

vi.mock("@/components/LazySpecimenViewer3D", () => ({
  LazySpecimenViewer3D: ({ commonName }: { commonName: string }) => (
    <div data-testid="specimen-3d-host" aria-label={`3D specimen of ${commonName}`}>
      3D {commonName}
    </div>
  ),
}));

const MODEL_SPECIES = ["snowy-owl", "walrus", "african-grey-parrot", "whale-shark"] as const;

function seedAtlas(ids: readonly string[] = MODEL_SPECIES) {
  window.localStorage.setItem(
    "biotap:v1:atlas",
    JSON.stringify(
      ids.map((speciesId) => ({
        speciesId,
        discoveredAt: "2026-12-22T12:00:00.000Z",
        bestPercent: 90,
        bestPoints: 90,
        timesSeen: 1,
        lastMode: "daily",
      })),
    ),
  );
  notifyPlayerStore();
}

describe("Atlas 3D preview list + modal", () => {
  beforeEach(() => {
    nav.pathname = "/atlas";
    nav.search = "";
    window.localStorage.clear();
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.sessionStorage.clear();
    notifyPlayerStore();
  });

  it("spaces the binomial and 3D Preview badge with flex wrap gaps", () => {
    seedAtlas();
    render(<AtlasView />);

    for (const id of MODEL_SPECIES) {
      const species = getSpecies(id);
      expect(species.media.model3dUrl).toBeTruthy();
      const meta = screen.getByTestId(`atlas-species-meta-${id}`);
      expect(meta.className).toMatch(/flex/);
      expect(meta.className).toMatch(/flex-wrap/);
      expect(meta.className).toMatch(/items-center/);
      expect(meta.className).toMatch(/gap-x-2/);
      expect(meta.className).toMatch(/gap-y-1/);
      const badge = screen.getByTestId(`atlas-3d-badge-${id}`);
      expect(badge).toHaveTextContent("3D Preview");
      expect(badge.className).toMatch(/shrink-0/);
      expect(within(meta).getByText(species.binomial)).toBeInTheDocument();
    }
  });

  it("opens an interactive 3D dialog from the species row and closes via button and Escape", async () => {
    const user = userEvent.setup();
    seedAtlas(["walrus"]);
    render(<AtlasView />);

    const row = screen.getByTestId("atlas-species-row-walrus");
    expect(row).toHaveClass("cursor-pointer");
    expect(row.getAttribute("aria-label")).toMatch(/^Walrus /);
    expect(row.getAttribute("aria-label")).toMatch(/3D Preview/);
    row.focus();
    expect(row).toHaveFocus();

    await user.click(row);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("heading", { name: "Walrus" })).toBeInTheDocument();
    expect(screen.getByTestId("atlas-species-3d")).toBeInTheDocument();
    expect(screen.getByTestId("specimen-3d-host")).toHaveAttribute("aria-label", "3D specimen of Walrus");
    expect(screen.getByTestId("atlas-specimen-view-toggle")).toBeInTheDocument();

    const close = screen.getByTestId("atlas-species-close");
    expect(close).toHaveClass("cursor-pointer");
    await user.click(close);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByTestId("atlas-species-3d")).not.toBeInTheDocument();
    expect(row).toHaveFocus();

    await user.click(row);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(row).toHaveFocus();
  });

  it("lets Photo toggle replace the 3D host without nested buttons in the list row", async () => {
    const user = userEvent.setup();
    seedAtlas(["snowy-owl"]);
    render(<AtlasView />);

    const row = screen.getByTestId("atlas-species-row-snowy-owl");
    expect(within(row).queryByRole("button")).toBeNull();
    await user.click(row);
    expect(screen.getByTestId("specimen-3d-host")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Photo" }));
    expect(screen.queryByTestId("specimen-3d-host")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Photo" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "3D" }));
    expect(screen.getByTestId("specimen-3d-host")).toBeInTheDocument();
  });

  it("keeps species copy in one sheet scroller under a slim close header", async () => {
    const user = userEvent.setup();
    seedAtlas(["african-grey-parrot"]);
    render(<AtlasView />);

    await user.click(screen.getByTestId("atlas-species-row-african-grey-parrot"));
    const dialog = await screen.findByRole("dialog");
    const header = screen.getByTestId("atlas-species-header");
    const sheet = screen.getByTestId("atlas-species-sheet");
    const copy = screen.getByTestId("atlas-species-copy");
    const toggle = screen.getByTestId("atlas-specimen-view-toggle");
    const modelButton = screen.getByRole("button", { name: "3D" });
    const photoButton = screen.getByRole("button", { name: "Photo" });

    expect(header).toContainElement(screen.getByRole("heading", { name: "African Grey Parrot" }));
    expect(header).toContainElement(screen.getByTestId("atlas-species-close"));
    expect(sheet).toContainElement(screen.getByTestId("atlas-species-3d"));
    expect(sheet).toContainElement(toggle);
    expect(sheet).toContainElement(copy);
    expect(copy.className).not.toMatch(/overflow-y-auto|overflow-auto/);
    expect(sheet.className).toMatch(/overflow-y-auto/);
    expect(dialog.querySelectorAll(".overflow-y-auto")).toHaveLength(1);
    expect(toggle.className).toMatch(/grid-cols-2/);
    expect(modelButton.className).toMatch(/w-full/);
    expect(photoButton.className).toMatch(/w-full/);
    expect(modelButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("specimen-3d-host")).toBeInTheDocument();
  });

  it("shows a cutout plate without a Plate/Photo toggle and keeps the photo credit", async () => {
    const user = userEvent.setup();
    const hoatzin = getSpecies("hoatzin");
    expect(hoatzin.media.cutoutUrl).toBe("/cutouts/hoatzin.webp");
    seedAtlas(["hoatzin"]);
    render(<AtlasView />);

    await user.click(screen.getByTestId("atlas-species-row-hoatzin"));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByTestId("atlas-species-plate")).toBeInTheDocument();
    expect(screen.getByTestId("specimen-cutout-plate")).toBeInTheDocument();
    expect(screen.queryByTestId("atlas-specimen-view-toggle")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Plate" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Photo" })).not.toBeInTheDocument();
    expect(screen.getByTestId("atlas-species-photo-credit")).toHaveTextContent(hoatzin.media.photoCredit);
  });

  it("lets the species list flow with the page on small screens and keeps a padded card header", () => {
    seedAtlas();
    render(<AtlasView />);
    const list = screen.getByTestId("atlas-species-list");
    const scroll = screen.getByTestId("atlas-species-list-scroll");
    expect(list.className).not.toMatch(/max-h-\[40dvh\]/);
    expect(list.className).not.toMatch(/overflow-auto/);
    expect(scroll.className).toMatch(/pt-3/);
    expect(screen.getByRole("heading", { name: "SPECIES" })).toBeInTheDocument();
    expect(screen.getByText(/4 discovered/)).toBeInTheDocument();
  });
});
