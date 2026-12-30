import { expect, test, type Page } from "@playwright/test";

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.removeItem("biotap_life_list_v1");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

function boxesOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return !(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y);
}

async function assertHudClearOfReticles(page: Page) {
  const corners = ["nw", "ne", "sw", "se"] as const;
  const chrome = [
    page.getByTestId("bio-scan-status"),
    page.getByTestId("bio-scan-optics"),
  ];
  for (const corner of corners) {
    const cornerBox = await page.getByTestId(`bio-scan-corner-${corner}`).boundingBox();
    expect(cornerBox).toBeTruthy();
    for (const item of chrome) {
      const chromeBox = await item.boundingBox();
      expect(chromeBox).toBeTruthy();
      expect(boxesOverlap(cornerBox!, chromeBox!), `${corner} overlaps HUD chrome`).toBeFalsy();
    }
  }
}

async function assertIdleFold(page: Page, viewportHeight: number) {
  const ids = ["bio-scan-page", "bio-scan-viewfinder", "bio-scan-open-camera", "bio-scan-choose-photo"] as const;
  for (const id of ids) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).toBeTruthy();
    expect(box!.y + box!.height, `${id} should sit above the fold`).toBeLessThanOrEqual(viewportHeight + 1);
  }
  const viewfinder = await page.getByTestId("bio-scan-viewfinder").boundingBox();
  const camera = await page.getByTestId("bio-scan-open-camera").boundingBox();
  expect(viewfinder).toBeTruthy();
  expect(camera).toBeTruthy();
  expect(camera!.y - (viewfinder!.y + viewfinder!.height)).toBeGreaterThanOrEqual(12);
}

async function uploadScanPhoto(page: Page) {
  await page.getByTestId("bio-scan-roll-input").setInputFiles({
    name: "field-frame.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
}

function catalogLockPayload() {
  return {
    ok: true,
    isWildlife: true,
    primary: {
      commonName: "Emperor Penguin",
      scientificName: "Aptenodytes forsteri",
      className: "Aves",
      order: "Sphenisciformes",
      family: "Spheniscidae",
      confidence: 93,
      keyFieldMarks: ["Golden ear patches", "Black-and-white tuxedo plumage"],
      habitatNote: "Breeds on Antarctic fast ice.",
    },
    lookalikes: [
      {
        commonName: "King Penguin",
        scientificName: "Aptenodytes patagonicus",
        confidence: 18,
        distinguishingMark: "Longer, more vivid orange ear patch",
        matchedSpeciesSlug: null,
        catalog: null,
      },
    ],
    matchedSpeciesSlug: "emperor-penguin",
    catalog: {
      slug: "emperor-penguin",
      catalogNumber: "001",
      commonName: "Emperor Penguin",
      scientificName: "Aptenodytes forsteri",
      className: "Aves",
      order: "Sphenisciformes",
      family: "Spheniscidae",
      taxon: "Birds",
      conservation: "Near Threatened",
      biome: "Coastal Antarctic fast ice",
    },
    lockReady: true,
  };
}

test.describe("Bio-Scanner HUD", () => {
  test.beforeEach(async ({ page }) => {
    await seedFresh(page);
  });

  test("idle HUD stays usable at 375, 390, and 1280 without overflow", async ({ page }) => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/scan");
      await expect(page.getByRole("heading", { name: "Bio-Scanner" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Aim the field lens" })).toBeVisible();
      await expect(page.getByTestId("bio-scan-status")).toContainText("BIO-SCAN");
      await expect(page.getByTestId("bio-scan-optics")).toContainText("FIELD OPTICS · READY");
      await expect(page.getByTestId("bio-scan-camera-roll")).toHaveCount(0);
      await expect(page.getByTestId("bio-scan-open-camera")).toBeVisible();
      await expect(page.getByTestId("bio-scan-choose-photo")).toBeVisible();
      await expect(page.getByTestId("bio-scan-life-list")).toContainText("Life List · 0 stamped");
      await expect(page.getByTestId("bio-scan-life-list")).toHaveAttribute("href", "/atlas?view=species&filter=seen");
      await expect(page.getByTestId("bio-scan-briefing")).toContainText("Stamp 85%+");
      await assertHudClearOfReticles(page);
      await assertNoHorizontalOverflow(page);
    }
  });

  test("idle header, viewfinder, and CTAs fit above the fold at 390x844", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/scan");
    await expect(page.getByTestId("bio-scan-open-camera")).toBeVisible();
    await assertIdleFold(page, 844);
    await assertHudClearOfReticles(page);
  });

  test("high-confidence catalog match stamps the Life List", async ({ page }) => {
    await page.route("**/api/bio-scan", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(catalogLockPayload()),
      });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/scan");
    await uploadScanPhoto(page);
    await expect(page.getByTestId("bio-scan-result-lock")).toBeVisible();
    await expect(page.getByText("In BioTap Atlas (#001)", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Emperor Penguin" })).toBeVisible();
    await page.getByTestId("bio-scan-stamp").click();
    await expect(page.getByTestId("bio-scan-stamped")).toBeVisible();
    await expect(page.getByTestId("bio-scan-life-list")).toContainText("Life List · 1 stamped");
    await expect(page.getByTestId("bio-scan-optics")).toContainText("LOCKED");
    const stored = await page.evaluate(() => window.localStorage.getItem("biotap_life_list_v1"));
    expect(stored).toContain("emperor-penguin");
    expect(stored).toContain("wild");
    await assertNoHorizontalOverflow(page);
  });

  test("low-confidence scans show lookalike field marks instead of a fake lock", async ({ page }) => {
    await page.route("**/api/bio-scan", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          isWildlife: true,
          primary: {
            commonName: "Red-throated Loon",
            scientificName: "Gavia stellata",
            className: "Aves",
            order: "Gaviiformes",
            family: "Gaviidae",
            confidence: 62,
            keyFieldMarks: ["Thin upturned bill"],
            habitatNote: "Coastal waters and northern lakes.",
          },
          lookalikes: [
            {
              commonName: "Pacific Loon",
              scientificName: "Gavia pacifica",
              confidence: 28,
              distinguishingMark: "Straight thicker bill, cleaner gray nape",
              matchedSpeciesSlug: null,
              catalog: null,
            },
            {
              commonName: "Common Loon",
              scientificName: "Gavia immer",
              confidence: 21,
              distinguishingMark: "Heavy dagger bill and checkered breeding back",
              matchedSpeciesSlug: null,
              catalog: null,
            },
          ],
          matchedSpeciesSlug: null,
          catalog: null,
          lockReady: false,
        }),
      });
    });
    await page.goto("/scan");
    await uploadScanPhoto(page);
    await expect(page.getByTestId("bio-scan-result-uncertain")).toBeVisible();
    await expect(page.getByText("thin upturned bill", { exact: false })).toBeVisible();
    await expect(page.getByTestId("bio-scan-stamp")).toHaveCount(0);
    await page.getByTestId("bio-scan-candidate").first().click();
    await expect(page.getByTestId("bio-scan-stamp")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("out-of-catalog wildlife can be stamped as a Field Discovery", async ({ page }) => {
    await page.route("**/api/bio-scan", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          isWildlife: true,
          primary: {
            commonName: "Moose",
            scientificName: "Alces alces",
            className: "Mammalia",
            order: "Artiodactyla",
            family: "Cervidae",
            confidence: 90,
            keyFieldMarks: ["Palmate antlers and a pendulous dewlap"],
            habitatNote: "Boreal forest, willow flats, and northern wetlands.",
          },
          lookalikes: [
            {
              commonName: "Elk",
              scientificName: "Cervus canadensis",
              confidence: 24,
              distinguishingMark: "Branching antlers without palmate plates",
              matchedSpeciesSlug: null,
              catalog: null,
            },
          ],
          matchedSpeciesSlug: null,
          catalog: null,
          lockReady: false,
        }),
      });
    });
    await page.goto("/scan");
    await uploadScanPhoto(page);
    await expect(page.getByTestId("bio-scan-result-discovery")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Moose" })).toBeVisible();
    await page.getByRole("button", { name: "Zoo / Sanctuary" }).click();
    await page.getByTestId("bio-scan-stamp").click();
    const stored = await page.evaluate(() => window.localStorage.getItem("biotap_life_list_v1"));
    expect(stored).toContain("field-alces-alces");
    expect(stored).toContain("isFieldDiscovery");
    expect(stored).toContain("zoo");
  });
});
