import { describe, expect, it } from "vitest";
import {
  atlasSpeciesHref,
  parseAtlasArchiveView,
  parseAtlasSpeciesFilter,
} from "./AtlasViewSwitcher";

describe("atlas archive view params", () => {
  it("maps Map and Species plus legacy Binder and Life List aliases", () => {
    expect(parseAtlasArchiveView(null)).toBe("map");
    expect(parseAtlasArchiveView("map")).toBe("map");
    expect(parseAtlasArchiveView("globe")).toBe("map");
    expect(parseAtlasArchiveView("species")).toBe("species");
    expect(parseAtlasArchiveView("binder")).toBe("species");
    expect(parseAtlasArchiveView("life-list")).toBe("species");
    expect(parseAtlasArchiveView("lifelist")).toBe("species");
    expect(parseAtlasArchiveView(null, "binder")).toBe("species");
    expect(parseAtlasArchiveView(null, "life-list")).toBe("species");
  });

  it("opens Seen IRL from filter=seen and legacy life-list views", () => {
    expect(parseAtlasSpeciesFilter("seen")).toBe("seen");
    expect(parseAtlasSpeciesFilter("discovered")).toBe("discovered");
    expect(parseAtlasSpeciesFilter(null, "life-list")).toBe("seen");
    expect(parseAtlasSpeciesFilter(null, "lifelist")).toBe("seen");
    expect(parseAtlasSpeciesFilter(null, null, "life-list")).toBe("seen");
    expect(parseAtlasSpeciesFilter(null, "binder")).toBe("all");
    expect(atlasSpeciesHref("seen")).toBe("/atlas?view=species&filter=seen");
  });
});
