import { expect, test, type Page } from "./biotap-test";

const VIEWPORTS = [
  { name: "360", width: 360, height: 800 },
  { name: "375", width: 375, height: 812 },
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 800 },
  { name: "1440", width: 1440, height: 900 },
] as const;

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    if (!window.sessionStorage.getItem("biotap:transect-seeded")) {
      window.localStorage.removeItem("biotap:v1:transect");
      window.localStorage.removeItem("biotap:v1:transectProgress");
      window.sessionStorage.setItem("biotap:transect-seeded", "1");
    }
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
  return !(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1);
}

async function assertInspectClearOfSpecimen(page: Page) {
  const inspect = page.getByTestId("transect-inspect");
  await expect(inspect).toBeVisible();
  await expect(inspect).toHaveCSS("cursor", "pointer");
  const inspectBox = await inspect.boundingBox();
  const stageBox = await page.getByTestId("transect-specimen-stage").boundingBox();
  expect(inspectBox, "Tap to inspect should be on screen").toBeTruthy();
  expect(stageBox, "Specimen stage should be on screen").toBeTruthy();
  expect(boxesOverlap(inspectBox!, stageBox!), "Tap to inspect must sit outside the specimen image").toBeFalsy();
}

async function assertNoClippedText(page: Page, testId: string) {
  const clipped = await page.getByTestId(testId).evaluate((el) => {
    const nodes = [el, ...el.querySelectorAll("h1, h2, p, button, a, span, label")];
    return nodes.some((node) => {
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden") return false;
      return node.scrollWidth > node.clientWidth + 1 && style.overflow !== "visible" && style.textOverflow !== "clip";
    });
  });
  expect(clipped, `${testId} has clipped text`).toBeFalsy();
}

async function setTransectMeters(page: Page, target: number) {
  const column = page.getByTestId("earth-column");
  await column.focus();
  await page.keyboard.press(target >= 0 ? "End" : "Home");
  let current = target >= 0 ? 6000 : -4000;
  const stepToward = async (delta: number, key: string) => {
    while ((delta > 0 && current + delta <= target) || (delta < 0 && current + delta >= target)) {
      await page.keyboard.press(key);
      current += delta;
    }
  };
  if (target >= 0) {
    await stepToward(-500, "PageDown");
    await stepToward(-50, "ArrowDown");
  } else {
    await stepToward(500, "PageUp");
    await stepToward(50, "ArrowUp");
  }
}

test.describe("Vertical Transect", () => {
  for (const viewport of VIEWPORTS) {
    test(`column, lock, reveal, pointer, and layout hold at ${viewport.name}px`, async ({ page }) => {
      await seedFresh(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/transect");
      await expect(page.getByTestId("transect-game")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Vertical Transect" })).toBeVisible();
      await expect(page.getByTestId("transect-species-name")).toBeVisible();
      await expect(page.getByTestId("transect-clue")).toBeVisible();
      await expect(page.getByTestId("transect-progress")).toBeVisible();
      await expect(page.getByTestId("earth-column")).toHaveAttribute("role", "slider");
      await expect(page.getByTestId("earth-column")).toHaveCSS("touch-action", "none");

      const media = page.getByTestId("transect-species-card");
      const mediaBox = await media.boundingBox();
      expect(mediaBox?.height ?? 0).toBeGreaterThan(220);
      expect(mediaBox?.width ?? 0).toBeGreaterThan(140);
      await expect(media).toHaveAttribute("data-specimen-view", "3d");
      await expect(page.getByTestId("transect-toggle-3d")).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByTestId("transect-toggle-photo")).toHaveAttribute("aria-pressed", "false");
      await assertInspectClearOfSpecimen(page);

      await setTransectMeters(page, 3800);
      await expect(page.getByTestId("transect-readout")).toHaveText("+3,800 m · High Alpine");
      await setTransectMeters(page, -650);
      await expect(page.getByTestId("transect-readout")).toHaveText("-650 m · Deep Ocean");

      await page.getByTestId("transect-zone-coast-wetlands").click();
      await expect(page.getByTestId("transect-readout")).toHaveText("+300 m · Coast");
      await page.getByTestId("transect-zone-forest-savanna").click();
      await expect(page.getByTestId("transect-readout")).toHaveText("+1,200 m · Forest");

      const lock = page.getByTestId("transect-lock");
      await expect(lock).toHaveCSS("cursor", "pointer");
      const lockBox = await lock.boundingBox();
      expect(lockBox, "Lock placement should be on screen").toBeTruthy();
      expect(lockBox!.y + lockBox!.height).toBeLessThanOrEqual(viewport.height + 1);
      await lock.click();

      await expect(page.getByTestId("transect-reveal")).toBeVisible();
      await expect(page.getByTestId("transect-true-band")).toBeVisible();
      const bandBox = await page.getByTestId("transect-true-band").boundingBox();
      expect(bandBox?.height ?? 0).toBeGreaterThanOrEqual(12);
      await expect(page.getByTestId("transect-round-score")).toContainText("/100");
      await expect(page.getByTestId("transect-why")).toBeVisible();
      const whyBox = await page.getByTestId("transect-why").boundingBox();
      expect(whyBox, "Reveal explanation should be on screen").toBeTruthy();
      expect(whyBox!.y + whyBox!.height).toBeLessThanOrEqual(viewport.height + 1);
      await expect(page.getByTestId("transect-next")).toHaveCSS("cursor", "pointer");
      const nextBox = await page.getByTestId("transect-next").boundingBox();
      expect(nextBox, "Next species should be on screen").toBeTruthy();
      expect(nextBox!.y + nextBox!.height).toBeLessThanOrEqual(viewport.height + 1);

      await assertNoHorizontalOverflow(page);
      await assertNoClippedText(page, "transect-game");

      const overflowButtons = await page.evaluate(() => {
        return [...document.querySelectorAll("button, a[href]")].flatMap((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return [];
          if (rect.right > window.innerWidth + 1 || rect.left < -1) {
            return [(el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 40)];
          }
          return [];
        });
      });
      expect(overflowButtons).toEqual([]);
    });
  }

  test("home and desktop nav expose a Transect entry", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByTestId("home-transect-card")).toBeVisible();
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Transect" }).click();
    await expect(page).toHaveURL(/\/transect/);
    await expect(page.getByTestId("transect-game")).toBeVisible();
  });

  test("daily completion persists across reload", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transect");
    await page.evaluate(() => window.localStorage.removeItem("biotap:v1:transectProgress"));
    for (let round = 0; round < 5; round++) {
      await setTransectMeters(page, round * 400 - 800);
      await page.getByTestId("transect-lock").click();
      await expect(page.getByTestId("transect-reveal")).toBeVisible();
      if (round < 4) await page.getByTestId("transect-next").click();
    }
    await page.getByTestId("transect-see-score").click();
    await expect(page.getByTestId("transect-summary")).toBeVisible();
    await expect(page.getByTestId("transect-share")).toHaveCSS("cursor", "pointer");
    await page.reload();
    await expect(page.getByTestId("transect-summary")).toBeVisible();
    await expect(page.getByTestId("transect-total")).toContainText("/500");
  });

  test("daily rounds default to uncropped 3D and keep Photo as a secondary toggle", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transect");
    await expect(page.getByTestId("transect-game")).toBeVisible();
    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "3d");
    await expect(page.getByTestId("transect-toggle-3d")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("specimen-3d-host")).toBeVisible();
    await expect(page.getByTestId("specimen-3d-canvas")).toBeVisible({ timeout: 30_000 });
    await assertInspectClearOfSpecimen(page);

    await page.getByTestId("transect-toggle-photo").click();
    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "photo");
    await expect(page.getByTestId("transect-toggle-photo")).toHaveAttribute("aria-pressed", "true");
    const photo = page.getByTestId("transect-photo-plate");
    await expect(photo).toBeVisible();
    await expect(photo).toHaveCSS("object-fit", "contain");
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await assertInspectClearOfSpecimen(page);

    await page.getByTestId("transect-lock").click();
    await page.getByTestId("transect-next").click();
    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "3d");
    await expect(page.getByTestId("transect-toggle-3d")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("transect-toggle-photo")).toHaveAttribute("aria-pressed", "false");
  });

  test("practice non-3D specimens render an uncropped cutout plate with inspect off the animal", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    // Date pins the practice seed (`${date}-practice`) so the run always includes
    // a cutout-only species. 2026-12-31's five practice rounds were all 3D.
    await page.goto("/transect?mode=practice&date=2026-12-27");
    await expect(page.getByTestId("transect-game")).toBeVisible();

    for (let round = 0; round < 5; round++) {
      const view = await page.getByTestId("transect-species-card").getAttribute("data-specimen-view");
      if (view === "plate") break;
      await page.getByTestId("transect-lock").click();
      if (round < 4) await page.getByTestId("transect-next").click();
    }

    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "plate");
    await expect(page.getByTestId("transect-view-toggle")).toBeVisible();
    await expect(page.getByTestId("transect-toggle-plate")).toHaveAttribute("aria-pressed", "true");
    const plate = page.getByTestId("transect-cutout-plate");
    await expect(plate).toBeVisible();
    await expect(plate).toHaveCSS("object-fit", "contain");
    await expect(plate).toHaveAttribute("data-photo-fit", "contain");
    await assertInspectClearOfSpecimen(page);
    await expect(page.locator("[data-testid='transect-species-card'] img")).toHaveCSS("object-fit", "contain");

    await page.getByTestId("transect-toggle-photo").click();
    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "photo");
    const photo = page.getByTestId("transect-photo-plate");
    await expect(photo).toBeVisible();
    await expect(photo).toHaveCSS("object-fit", "contain");
    await expect(photo).toHaveAttribute("data-photo-fit", "contain");
    await assertInspectClearOfSpecimen(page);
  });

  test("daily and practice rounds keep a live 3D specimen after every advance", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    for (const path of ["/transect", "/transect?mode=practice"] as const) {
      await page.goto(path);
      await expect(page.getByTestId("transect-game")).toBeVisible();
      for (let round = 0; round < 5; round++) {
        const card = page.getByTestId("transect-species-card");
        const view = await card.getAttribute("data-specimen-view");
        if (view === "3d") {
          await expect(page.getByTestId("transect-toggle-3d")).toHaveAttribute("aria-pressed", "true");
          await expect(page.getByTestId("specimen-3d-host")).toBeVisible();
          await expect(page.getByTestId("specimen-3d-host")).toHaveAttribute("data-specimen-live", "true", {
            timeout: 30_000,
          });
          await expect(page.getByTestId("specimen-3d-canvas")).toBeVisible();
          await expect(page.getByText("Photo unavailable")).toHaveCount(0);
        }
        await assertNoHorizontalOverflow(page);
        await page.getByTestId("transect-lock").click();
        await expect(page.getByTestId("transect-reveal")).toBeVisible();
        if (round < 4) {
          await expect(page.getByTestId("transect-next")).toHaveCSS("cursor", "pointer");
          await page.getByTestId("transect-next").click();
        }
      }
    }
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("desktop daily transect keeps 3D default and inspect off the specimen", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/transect");
    await expect(page.getByTestId("transect-game")).toBeVisible();
    await expect(page.getByTestId("transect-species-card")).toHaveAttribute("data-specimen-view", "3d");
    await expect(page.getByTestId("specimen-3d-canvas")).toBeVisible({ timeout: 30_000 });
    await assertInspectClearOfSpecimen(page);
    await assertNoHorizontalOverflow(page);
    await assertNoClippedText(page, "transect-game");
  });
});
