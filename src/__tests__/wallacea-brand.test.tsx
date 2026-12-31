import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FieldSlateHub } from "@/components/FieldSlateHub";
import { HomeHub } from "@/components/HomeHub";
import { ProfileView } from "@/components/ProfileView";
import { biotapManifest } from "@/lib/pwa";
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

function expectNoWorkingName(html: string, surface: string) {
  expect(html, `${surface} still contains the working name`).not.toContain("BioTap");
  expect(html, `${surface} still contains the working name`).not.toContain("BIOTAP");
}

describe("Wallacea brand surfaces", () => {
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

  it("keeps BioTap out of rendered Home, Play, and Profile HTML", () => {
    const home = render(<HomeHub />);
    expectNoWorkingName(home.container.innerHTML, "Home");
    expect(home.container.innerHTML).toContain("Wallacea");
    home.unmount();

    const play = render(<FieldSlateHub />);
    expectNoWorkingName(play.container.innerHTML, "Play");
    expect(play.container.innerHTML).toContain("Wallacea");
    play.unmount();

    const profile = render(<ProfileView />);
    expectNoWorkingName(profile.container.innerHTML, "Profile");
    expect(profile.container.innerHTML).toContain("Wallacea");
  });

  it("publishes a Wallacea PWA manifest with no working-name leftovers", () => {
    const manifest = biotapManifest();
    const serialized = JSON.stringify(manifest);
    expect(manifest.name).toBe("Wallacea");
    expect(manifest.short_name).toBe("Wallacea");
    expectNoWorkingName(serialized, "manifest helper");

    const file = readFileSync(resolve(process.cwd(), "public/manifest.webmanifest"), "utf8");
    expectNoWorkingName(file, "public manifest");
    expect(file).toContain('"name": "Wallacea"');
    expect(file).toContain('"short_name": "Wallacea"');
  });
});
