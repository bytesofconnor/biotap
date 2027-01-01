import { describe, expect, it } from "vitest";
import {
  SPECIMEN_BASE_AZIMUTH,
  specimenDefaultAzimuth,
  specimenIntroSweep,
} from "@/components/specimen/specimenViewer";

describe("specimenDefaultAzimuth", () => {
  it("keeps the shared camera yaw for species without an offset", () => {
    expect(specimenDefaultAzimuth()).toBe(SPECIMEN_BASE_AZIMUTH);
    expect(specimenDefaultAzimuth("arctic-fox")).toBe(SPECIMEN_BASE_AZIMUTH);
    expect(specimenDefaultAzimuth("capybara")).toBe(SPECIMEN_BASE_AZIMUTH);
  });

  it("yaws snow-leopard to a front-facing default", () => {
    expect(specimenDefaultAzimuth("snow-leopard")).toBeCloseTo(0, 10);
  });

  it("yaws bornean-orangutan to a front-facing default", () => {
    expect(specimenDefaultAzimuth("bornean-orangutan")).toBeCloseTo(SPECIMEN_BASE_AZIMUTH + Math.PI, 10);
  });
});

describe("specimenIntroSweep", () => {
  it("keeps the shared 300° intro for other species", () => {
    expect(specimenIntroSweep("arctic-fox")).toBeCloseTo((300 * Math.PI) / 180, 10);
    expect(specimenIntroSweep("capybara")).toBeCloseTo((300 * Math.PI) / 180, 10);
  });

  it("returns snow-leopard to the front-facing pose after the intro", () => {
    expect(specimenIntroSweep("snow-leopard")).toBeCloseTo(Math.PI * 2, 10);
  });

  it("returns bornean-orangutan to the front-facing pose after the intro", () => {
    expect(specimenIntroSweep("bornean-orangutan")).toBeCloseTo(Math.PI * 2, 10);
  });
});
