import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlayNavMenu } from "@/components/PlayNavMenu";
import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG } from "@/data";
import { atlasSubtitle, discoveredCopy, fieldNavItemIsActive } from "@/lib/fieldNav";
import { notifyPlayerStore } from "@/lib/player-store";

const nav = vi.hoisted(() => ({
  pathname: "/",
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

describe("field nav helpers", () => {
  it("marks Birds active on /birds and /play?mode=birds", () => {
    expect(fieldNavItemIsActive("birds", "/birds", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("birds", "/play", new URLSearchParams("mode=birds"))).toBe(true);
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams("mode=birds"))).toBe(false);
  });

  it("marks Practice active only for endless mode", () => {
    expect(fieldNavItemIsActive("practice", "/play", new URLSearchParams("mode=endless"))).toBe(true);
    expect(fieldNavItemIsActive("daily", "/play/daily", new URLSearchParams())).toBe(true);
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams())).toBe(false);
    expect(fieldNavItemIsActive("daily", "/play", new URLSearchParams("mode=endless"))).toBe(false);
  });

  it("uses honest empty discovery copy from the live catalog size", () => {
    expect(discoveredCopy(0, SPECIES_CATALOG.length)).toBe(`0/${SPECIES_CATALOG.length} discovered · Start today's 5`);
    expect(atlasSubtitle(0, SPECIES_CATALOG.length)).toBe("Ranges, realms, and life list");
    expect(atlasSubtitle(0, SPECIES_CATALOG.length)).not.toBe("Start today's 5");
    expect(discoveredCopy(12, SPECIES_CATALOG.length)).toBe(`12/${SPECIES_CATALOG.length} discovered`);
  });
});

describe("unified Field Journal drawer", () => {
  beforeEach(() => {
    window.localStorage.clear();
    notifyPlayerStore();
    nav.pathname = "/";
    nav.search = "";
  });

  it("opens the same branded drawer from TopNav with live zero-progress copy", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const drawer = await screen.findByRole("dialog", { name: "Wallacea" });
    expect(within(drawer).queryByText("FIELD EDITION")).not.toBeInTheDocument();
    expect(within(drawer).getByTestId("field-status-strip")).toHaveTextContent("0 day streak");
    expect(within(drawer).getByTestId("field-status-strip")).toHaveTextContent("Trail Scribe");
    expect(within(drawer).getByText(`0/${SPECIES_CATALOG.length} discovered · Start today's 5`)).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: /Field Atlas/ })).toHaveTextContent("Ranges, realms, and life list");
    expect(within(drawer).getByRole("link", { name: /Daily 5/ })).toHaveAttribute("href", "/play/daily");
    expect(within(drawer).getByRole("link", { name: /Birds/ })).toHaveAttribute("href", "/birds");
    const relativesIcon = within(drawer).getByRole("link", { name: /Relatives/ }).querySelector("svg")?.innerHTML;
    const practiceIcon = within(drawer).getByRole("link", { name: /Practice/ }).querySelector("svg")?.innerHTML;
    expect(relativesIcon).toBeTruthy();
    expect(practiceIcon).toBeTruthy();
    expect(relativesIcon).not.toBe(practiceIcon);
    expect(within(drawer).getByRole("link", { name: /Rankings/ })).toHaveAttribute("href", "/rankings");
    expect(within(drawer).queryByRole("button", { name: "Field Guide" })).not.toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    expect(within(drawer).queryByRole("link", { name: "Wallacea home" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Primary mobile" })).toBeTruthy();
  });

  it("shows live atlas progress and career rank from local stats", async () => {
    const user = userEvent.setup();
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify(
        SPECIES_CATALOG.slice(0, 6).map((species) => ({
          speciesId: species.id,
          discoveredAt: `${iso}T12:00:00.000Z`,
          bestPercent: 80,
          bestPoints: 80,
          timesSeen: 1,
          lastMode: "daily",
        })),
      ),
    );
    window.localStorage.setItem(
      "biotap:v1:stats",
      JSON.stringify({
        streak: { current: 4, best: 4, lastCompletedDate: iso },
        totalRuns: 4,
        totalPerfects: 0,
        bestDailyScore: 700,
        birdsRuns: 0,
      }),
    );
    notifyPlayerStore();
    render(<TopNav />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const strip = await screen.findByTestId("field-status-strip");
    expect(strip).toHaveTextContent("4 day streak");
    expect(strip).toHaveTextContent(`6/${SPECIES_CATALOG.length} discovered`);
    expect(strip.querySelector("[role='progressbar']")).toHaveAttribute("aria-valuenow", "6");
  });

  it("marks the current TopNav route with aria-current and HERE", async () => {
    const user = userEvent.setup();
    nav.pathname = "/atlas";
    render(<TopNav />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const atlas = await screen.findByRole("link", { name: /Field Atlas/ });
    expect(atlas).toHaveAttribute("aria-current", "page");
    expect(atlas).toHaveTextContent("HERE");
    expect(within(screen.getByRole("dialog", { name: "Wallacea" })).getByRole("link", { name: /Daily 5/ })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("treats /birds as the Birds destination in the Play drawer", async () => {
    nav.pathname = "/birds";
    render(<PlayNavMenu open onClose={() => undefined} onOpenGuide={() => undefined} />);
    const birds = await screen.findByRole("link", { name: /Birds/ });
    expect(birds).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Field Guide" })).toBeInTheDocument();
  });

  it("keeps the Wallacea mark in the header and starts the drawer on the status card", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const drawer = await screen.findByRole("dialog", { name: "Wallacea" });
    expect(document.querySelectorAll("svg").length).toBeGreaterThan(1);
    expect(screen.getByRole("link", { name: "Wallacea home" })).toBeInTheDocument();
    expect(within(drawer).queryByRole("link", { name: "Wallacea home" })).not.toBeInTheDocument();
    expect(within(drawer).getByTestId("field-status-strip")).toBeInTheDocument();
    expect(within(drawer).queryByText("FIELD EDITION")).not.toBeInTheDocument();
    const ids = [...document.querySelectorAll("[id]")].map((node) => node.id).filter(Boolean);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("closes the TopNav drawer with Escape and restores focus", async () => {
    const user = userEvent.setup();
    render(<TopNav />);
    const menu = screen.getByRole("button", { name: "Open menu" });
    await user.click(menu);
    expect(await screen.findByRole("dialog", { name: "Wallacea" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(document.getElementById("mobile-primary-nav")).toBeNull();
    expect(menu).toHaveFocus();
  });
});
