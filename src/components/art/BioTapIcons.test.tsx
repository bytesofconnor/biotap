import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  BioTapMark,
  DriverIcon,
  FieldGuideDiagram,
  NaturalistRankCrest,
  PRACTICE_PACK_ICON_MAP,
  PracticePackIcon,
  type EarthForceDriverId,
  type NaturalistRankId,
  type PracticePackId,
} from "./BioTapIcons";

const PACKS = Object.keys(PRACTICE_PACK_ICON_MAP) as PracticePackId[];
const DRIVERS: EarthForceDriverId[] = [
  "cold-current",
  "rain-shadow",
  "deep-trench",
  "gondwana-relic",
  "sky-island",
  "arid-belt",
  "equatorial-belt",
  "polar-ice",
  "temperate-boreal",
];
const RANKS: NaturalistRankId[] = [
  "trail-scribe",
  "ridge-scout",
  "habitat-reader",
  "biome-cartographer",
  "chief-naturalist",
];

describe("BioTapIcons", () => {
  it("renders all 9 practice pack emblems", () => {
    expect(PACKS).toHaveLength(9);
    for (const packId of PACKS) {
      const { container, unmount } = render(<PracticePackIcon packId={packId} title={packId} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("renders all 9 Earth Forces driver icons", () => {
    expect(DRIVERS).toHaveLength(9);
    for (const driverId of DRIVERS) {
      const { container, unmount } = render(<DriverIcon driverId={driverId} title={driverId} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("renders all 5 naturalist rank crests", () => {
    expect(RANKS).toHaveLength(5);
    for (const rankId of RANKS) {
      const { container, unmount } = render(<NaturalistRankCrest rankId={rankId} title={rankId} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("renders the Wallacea Strait mark", () => {
    const { container } = render(<BioTapMark title="Wallacea" />);
    const svg = container.querySelector("svg");
    expect(svg).toBeTruthy();
    expect(svg?.querySelector("circle")).toBeTruthy();
    expect(svg?.querySelectorAll("path").length).toBe(2);
    expect(container.innerHTML).toContain("#E5B35C");
    expect(container.innerHTML).toContain("#4CD68A");
    expect(container.innerHTML).toContain("#00000F");
    expect(container.innerHTML).not.toContain("BioTap");
  });

  it("renders all 3 Field Guide diagrams", () => {
    for (const rule of [1, 2, 3] as const) {
      const { container, unmount } = render(<FieldGuideDiagram rule={rule} title={`Rule ${rule}`} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });
});
