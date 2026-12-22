import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SPECIES_CATALOG } from "@/data";
import { isValidRange } from "@/domain/geo";
import {
  CURATED_DRIVERS,
  DRIVER_ORDER,
  DRIVERS,
  getSpeciesDriver,
  inferDriver,
  rangeStats,
  forceCategoryForDriver,
  forceTypesForCategory,
  filterSpeciesByDriver,
  earthForcesPackPool,
  EARTH_FORCES_PACK_DRIVERS,
  speciesToDriverInput,
  type DriverSpeciesInput,
} from "./drivers";
import { earthForcesLayerStates, EARTH_FORCES_LAYER_IDS } from "./earthForcesLayers";

const DATA = path.resolve(__dirname, "../../data");
const forces = JSON.parse(fs.readFileSync(path.join(DATA, "earth-forces.geojson"), "utf8"));
const corpus: DriverSpeciesInput[] = SPECIES_CATALOG.map((species) => speciesToDriverInput(species));

const linesOf = (feature: { geometry: { type: string; coordinates: number[][] | number[][][] } }): number[][][] =>
  feature.geometry.type === "LineString"
    ? [feature.geometry.coordinates as number[][]]
    : (feature.geometry.coordinates as number[][][]);

describe("earth-forces.geojson", () => {
  it("T21-1 is a FeatureCollection with the 13 expected forces in 4 forceTypes", () => {
    expect(forces.type).toBe("FeatureCollection");
    expect(forces.features).toHaveLength(13);
    const byType: Record<string, string[]> = {};
    for (const feature of forces.features) (byType[feature.properties.forceType] ??= []).push(feature.properties.id);
    expect(byType.trench.sort()).toEqual(["wallaces-line", "webers-line"]);
    expect(byType.cold_current.sort()).toEqual([
      "antarctic-circumpolar-current",
      "benguela-current",
      "california-current",
      "humboldt-current",
    ]);
    expect(byType.warm_current.sort()).toEqual(["gulf-stream-north-atlantic-drift", "kuroshio-current"]);
    expect(byType.uplift.sort()).toEqual([
      "andes-spine",
      "east-african-rift",
      "himalaya-tibetan-arc",
      "rocky-mountains-sierra-nevada",
      "southern-alps-nz",
    ]);
    const ids = new Set<string>();
    for (const feature of forces.features) {
      const props = feature.properties;
      for (const key of ["id", "name", "forceType", "driverId", "summary"]) expect(typeof props[key], key).toBe("string");
      expect(feature.id).toBe(props.id);
      expect(ids.has(props.id)).toBe(false);
      ids.add(props.id);
      expect(["LineString", "MultiLineString"]).toContain(feature.geometry.type);
      expect(props.summary.trim().split(/(?<=[.!?])\s+/)).toHaveLength(1);
    }
  });

  it("T21-3 every coordinate is a finite [lon, lat] within [-180, 180] × [-90, 90]", () => {
    let n = 0;
    for (const feature of forces.features) {
      for (const line of linesOf(feature)) {
        expect(line.length).toBeGreaterThanOrEqual(2);
        for (const coord of line) {
          n++;
          expect(coord).toHaveLength(2);
          expect(Number.isFinite(coord[0]) && Number.isFinite(coord[1])).toBe(true);
          expect(coord[0]).toBeGreaterThanOrEqual(-180);
          expect(coord[0]).toBeLessThanOrEqual(180);
          expect(coord[1]).toBeGreaterThanOrEqual(-90);
          expect(coord[1]).toBeLessThanOrEqual(90);
        }
      }
    }
    expect(n).toBeGreaterThan(500);
  });

  it("T21-4 no antimeridian wrap artifacts (no segment jumps more than 180° in longitude)", () => {
    for (const feature of forces.features) {
      for (const line of linesOf(feature)) {
        for (let i = 1; i < line.length; i++) {
          expect(Math.abs((line[i]?.[0] ?? 0) - (line[i - 1]?.[0] ?? 0)), feature.properties.id).toBeLessThanOrEqual(180);
        }
      }
    }
  });

  it("T21-5 the Antarctic Circumpolar Current is split cleanly at ±180° and closes seamlessly", () => {
    const acc = forces.features.find(
      (feature: { properties: { id: string } }) => feature.properties.id === "antarctic-circumpolar-current",
    );
    expect(acc.geometry.type).toBe("MultiLineString");
    expect(acc.geometry.coordinates).toHaveLength(2);
    const [a, b] = acc.geometry.coordinates as [number[][], number[][]];
    const [west, east] = (a[0]?.[0] ?? 0) < (b[0]?.[0] ?? 0) ? [a, b] : [b, a];
    expect(west.every((point) => (point[0] ?? 0) <= 0)).toBe(true);
    expect(east.every((point) => (point[0] ?? 0) >= 0)).toBe(true);
    expect(west[0]?.[0]).toBe(-180);
    expect(east[east.length - 1]?.[0]).toBe(180);
    expect(west[0]?.[1]).toBeCloseTo(east[east.length - 1]?.[1] ?? 0, 6);
    expect(west[west.length - 1]).toEqual(east[0]);
    for (const line of [west, east]) {
      for (const point of line) {
        expect(point[1]).toBeLessThan(-40);
        expect(point[1]).toBeGreaterThan(-70);
      }
    }
  });

  it("T21-6 curves are smooth: no vertex turns more than 25°", () => {
    const bearing = (p: number[], q: number[]) => {
      const k = Math.cos(((((p[1] ?? 0) + (q[1] ?? 0)) / 2) * Math.PI) / 180);
      return Math.atan2(((q[0] ?? 0) - (p[0] ?? 0)) * k, (q[1] ?? 0) - (p[1] ?? 0));
    };
    for (const feature of forces.features) {
      for (const line of linesOf(feature)) {
        for (let i = 1; i < line.length - 1; i++) {
          let turn =
            (Math.abs(bearing(line[i] ?? [], line[i + 1] ?? []) - bearing(line[i - 1] ?? [], line[i] ?? [])) * 180) /
            Math.PI;
          if (turn > 180) turn = 360 - turn;
          expect(turn, `${feature.properties.id} vertex ${i}`).toBeLessThanOrEqual(25);
        }
      }
    }
  });
});

describe("driver badges (#21)", () => {
  it("T21-7 defines exactly 9 drivers, each with label, colors, blurb, and field-guide rule", () => {
    expect(DRIVER_ORDER).toHaveLength(9);
    expect(new Set(DRIVER_ORDER).size).toBe(9);
    expect(DRIVER_ORDER).toContain("temperate-forest");
    expect(DRIVERS["temperate-forest"].label).toBe("Temperate & Boreal");
    expect(DRIVERS["temperate-forest"].color).toBe("#52b788");
    for (const id of DRIVER_ORDER) {
      const meta = DRIVERS[id];
      expect(meta.label.length).toBeGreaterThan(2);
      expect(meta.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(meta.blurb.endsWith(".")).toBe(true);
      expect([1, 2, 3]).toContain(meta.rule);
    }
  });

  it("T21-8 every species in the merged catalog gets a valid driver and a one-line why", () => {
    expect(corpus.length).toBeGreaterThan(0);
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(100);
    expect(SPECIES_CATALOG.every((species) => isValidRange(species.range))).toBe(true);
    for (const species of corpus) {
      const driver = getSpeciesDriver(species);
      expect(DRIVER_ORDER, species.id).toContain(driver.driverId);
      expect(driver.why.trim().length, species.id).toBeGreaterThan(10);
      expect(driver.label).toBe(DRIVERS[driver.driverId].label);
    }
  });

  it("T21-9 every catalog species resolves from an explicit or curated driver, not the inference fallback", () => {
    const fallback = corpus.filter((species) => getSpeciesDriver(species).source === "inferred").map((species) => species.id);
    expect(fallback, "add these ids to CURATED_DRIVERS").toEqual([]);
    expect(getSpeciesDriver(speciesToDriverInput(SPECIES_CATALOG.find((species) => species.id === "olm")!)).driverId).toBe(
      "sky-island",
    );
  });

  it("T21-10 explicit driverId wins; invalid explicit values are ignored", () => {
    const base = { id: "snowy-owl", biome: "alpine-polar" };
    expect(getSpeciesDriver({ ...base, driverId: "sky-island" })).toMatchObject({ driverId: "sky-island", source: "explicit" });
    expect(getSpeciesDriver({ ...base, driverId: "not-a-driver" })).toMatchObject({ driverId: "polar-ice", source: "curated" });
    expect(getSpeciesDriver(base).driverId).toBe("polar-ice");
  });

  it("T21-11 inference is deterministic and handles antimeridian-spanning ranges", () => {
    const ring = {
      type: "Polygon",
      coordinates: [[[170, -50], [180, -50], [-170, -50], [-170, -46], [170, -46], [170, -50]]],
    };
    const stats = rangeStats(JSON.stringify(ring))!;
    expect(Math.abs(Math.abs(stats.centroidLon) - 180)).toBeLessThan(5);
    const unknown = {
      id: "unknown-southern-ocean-bird",
      realm: "Antarctic",
      biome: "marine-coastal",
      fieldNote: "Glides over the Southern Ocean.",
      rangeGeoJson: ring,
    };
    const a = inferDriver(unknown);
    const b = inferDriver(unknown);
    expect(a).toEqual(b);
    expect(a.driverId).toBe("cold-current");
    expect(getSpeciesDriver({ id: "totally-unknown" }).driverId).toBeDefined();
    expect(rangeStats("not json")).toBeNull();
  });
});

describe("Earth Forces lens (#22)", () => {
  const vis = (states: Record<string, string>, ids: string[]) => ids.map((id) => states[id]);

  it("T22-1 lens off hides every Earth Forces layer", () => {
    const states = earthForcesLayerStates({ enabled: false, focus: "all" });
    expect(Object.keys(states).sort()).toEqual([...EARTH_FORCES_LAYER_IDS].sort());
    expect(Object.values(states).every((value) => value === "none")).toBe(true);
  });

  it("T22-2 lens on with focus 'all' shows all layers; a focused category shows only its layers", () => {
    const all = earthForcesLayerStates({ enabled: true, focus: "all" });
    expect(Object.values(all).every((value) => value === "visible")).toBe(true);
    const trench = earthForcesLayerStates({ enabled: true, focus: "trench" });
    expect(vis(trench, ["earth-forces-trench-casing", "earth-forces-trench"])).toEqual(["visible", "visible"]);
    expect(vis(trench, ["earth-forces-cold", "earth-forces-warm", "earth-forces-uplift"])).toEqual(["none", "none", "none"]);
    const currents = earthForcesLayerStates({ enabled: true, focus: "currents" });
    expect(vis(currents, ["earth-forces-cold", "earth-forces-warm"])).toEqual(["visible", "visible"]);
    expect(vis(currents, ["earth-forces-trench", "earth-forces-uplift"])).toEqual(["none", "none"]);
    const uplift = earthForcesLayerStates({ enabled: true, focus: "uplift" });
    expect(vis(uplift, ["earth-forces-uplift-casing", "earth-forces-uplift"])).toEqual(["visible", "visible"]);
  });

  it("T22-3 drivers map to the force category that explains them", () => {
    expect(forceCategoryForDriver("deep-trench")).toBe("trench");
    expect(forceCategoryForDriver("cold-current")).toBe("currents");
    expect(forceCategoryForDriver("polar-ice")).toBe("currents");
    expect(forceCategoryForDriver("sky-island")).toBe("uplift");
    expect(forceCategoryForDriver("rain-shadow")).toBe("uplift");
    expect(forceCategoryForDriver("gondwana-relic")).toBeNull();
    expect(forceTypesForCategory("currents")).toEqual(["cold_current", "warm_current"]);
    expect(forceTypesForCategory("all")).toHaveLength(4);
  });
});

describe("Field Atlas driver filter + Earth Forces pack (#23)", () => {
  it("T23-1 filtering by driver returns only discovered species with that driver, and 'all' returns everything", () => {
    const discovered = corpus.slice(0, 40);
    for (const driver of DRIVER_ORDER) {
      const out = filterSpeciesByDriver(discovered, driver);
      expect(out.every((species) => getSpeciesDriver(species).driverId === driver)).toBe(true);
      expect(out.length).toBe(discovered.filter((species) => getSpeciesDriver(species).driverId === driver).length);
    }
    expect(filterSpeciesByDriver(discovered, "all")).toHaveLength(discovered.length);
    const total = DRIVER_ORDER.reduce((n, driver) => n + filterSpeciesByDriver(corpus, driver).length, 0);
    expect(total).toBe(corpus.length);
  });

  it("T23-2 Earth Forces pack pool contains only its 5 featured drivers and has at least 5 species", () => {
    const pool = earthForcesPackPool(corpus);
    expect(pool.length).toBeGreaterThanOrEqual(5);
    expect(pool.every((species) => EARTH_FORCES_PACK_DRIVERS.includes(getSpeciesDriver(species).driverId))).toBe(true);
    expect(CURATED_DRIVERS["komodo-dragon"]?.[0]).toBe("deep-trench");
  });
});
