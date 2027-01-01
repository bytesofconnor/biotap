import { expect, test, type Page } from "./biotap-test";

async function seed(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:atlas",
      JSON.stringify([
        {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 91,
          bestPoints: 91,
          timesSeen: 2,
          lastMode: "daily",
        },
        {
          speciesId: "jaguar",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: 88,
          bestPoints: 88,
          timesSeen: 1,
          lastMode: "daily",
        },
      ]),
    );
  });
}

async function overflowWidth(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function assertFullBleedThumb(page: Page, speciesId: string) {
  const media = page.getByTestId(`binder-media-${speciesId}`);
  await expect(media).toBeVisible();
  const photo = media.locator("img[data-photo-fit='cover']");
  await expect(photo).toBeVisible();
  await expect(photo).toHaveCSS("object-fit", "cover");
  await expect(media.locator("img")).toHaveCount(1);
  const metrics = await media.evaluate((stage) => {
    const img = stage.querySelector("img[data-photo-fit='cover']");
    if (!(img instanceof HTMLImageElement)) return null;
    const stageBox = stage.getBoundingClientRect();
    const imgBox = img.getBoundingClientRect();
    return {
      stageLeft: stageBox.left,
      stageTop: stageBox.top,
      stageRight: stageBox.right,
      stageBottom: stageBox.bottom,
      imgLeft: imgBox.left,
      imgTop: imgBox.top,
      imgRight: imgBox.right,
      imgBottom: imgBox.bottom,
      fit: getComputedStyle(img).objectFit,
    };
  });
  expect(metrics).toBeTruthy();
  expect(metrics!.fit).toBe("cover");
  expect(metrics!.imgLeft).toBeLessThanOrEqual(metrics!.stageLeft + 1);
  expect(metrics!.imgTop).toBeLessThanOrEqual(metrics!.stageTop + 1);
  expect(metrics!.imgRight).toBeGreaterThanOrEqual(metrics!.stageRight - 1);
  expect(metrics!.imgBottom).toBeGreaterThanOrEqual(metrics!.stageBottom - 1);
}

test.describe("Atlas binder and life list", () => {
  test("binder view, card flip, and wild stamp stay usable on a phone", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas");
    await expect(page.getByRole("heading", { name: "Field Atlas" })).toBeVisible();
    await expect(page.getByTestId("atlas-view-map")).toBeVisible();
    await expect(page.getByTestId("atlas-view-species")).toBeVisible();
    await page.getByTestId("atlas-view-species").click();
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    await expect(page.getByTestId("binder-visible-count")).toHaveText("750 species");
    expect(await page.locator("[data-testid^='binder-card-']").count()).toBeLessThanOrEqual(48);
    await page.getByTestId("binder-show-more").click();
    expect(await page.locator("[data-testid^='binder-card-']").count()).toBeGreaterThan(48);
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.getByTestId("binder-card-snow-leopard").click();
    const card = page.getByTestId("specimen-flip-card");
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute("data-flipped", "false");
    const flipBoxBefore = await page.getByTestId("specimen-flip-switch").boundingBox();
    await page.getByTestId("specimen-flip-toggle").click();
    await expect(card).toHaveAttribute("data-flipped", "true");
    const flipBoxAfter = await page.getByTestId("specimen-flip-switch").boundingBox();
    expect(flipBoxBefore).toBeTruthy();
    expect(flipBoxAfter).toBeTruthy();
    expect(Math.abs(flipBoxAfter!.x - flipBoxBefore!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(flipBoxAfter!.y - flipBoxBefore!.y)).toBeLessThanOrEqual(1);
    await page.getByTestId("life-stamp-wild").click();
    await expect(page.getByTestId("life-stamp-wild")).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId("specimen-flip-toggle-back").click();
    await expect(page.getByTestId("specimen-life-stamp")).toContainText("WILD");
    await page.getByTestId("specimen-card-close").click();
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.getByTestId("binder-filter-seen-in-real-life").click();
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toHaveAttribute("data-collected", "true");
    await expect(page.getByTestId("binder-card-snow-leopard")).toHaveCSS("opacity", "1");
    await expect(page.getByTestId("binder-card-snow-leopard").locator(".passport-seal")).toBeVisible();
    await expect(page.getByTestId("open-bio-scanner")).toHaveAttribute("href", "/scan");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("binder view, card flip, and wild stamp stay usable on desktop", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/atlas?view=species");
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page.getByTestId("binder-card-snow-leopard")).toBeVisible();
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.getByTestId("binder-card-snow-leopard").click();
    await page.getByTestId("specimen-flip-toggle").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("specimen-flip-card")).toHaveAttribute("data-flipped", "true");
    await page.getByTestId("life-stamp-wild").click();
    await expect(page.getByTestId("life-stamp-wild")).toHaveAttribute("aria-pressed", "true");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("flipped specimen card back scrolls to Game Mastery on a phone", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?view=species");
    await page.getByTestId("binder-species-search").fill("Superb Lyrebird");
    await page.getByTestId("binder-card-superb-lyrebird").click();
    const card = page.getByTestId("specimen-flip-card");
    await expect(card).toBeVisible();
    await page.getByTestId("specimen-flip-toggle").click();
    await expect(card).toHaveAttribute("data-flipped", "true");
    await expect(card).toHaveAttribute("data-settled", "true");

    const scroll = page.getByTestId("specimen-card-scroll");
    await expect(scroll).toBeVisible();
    const overflow = await scroll.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        overflowY: style.overflowY,
        touchAction: style.touchAction,
        scrollHeight: node.scrollHeight,
        clientHeight: node.clientHeight,
      };
    });
    expect(overflow.overflowY).toBe("auto");
    expect(overflow.touchAction).toContain("pan-y");
    expect(overflow.scrollHeight).toBeGreaterThan(overflow.clientHeight + 24);

    const cardStyle = await card.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        transformStyle: style.transformStyle,
        transform: style.transform,
      };
    });
    expect(cardStyle.transformStyle).not.toBe("preserve-3d");

    await scroll.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    await expect(page.getByTestId("specimen-game-mastery")).toBeVisible();
    await expect(page.getByText("GAME MASTERY")).toBeVisible();
    await expect(page.getByTestId("life-date-input")).toBeVisible();
    await expect(page.getByTestId("life-location-input")).toBeVisible();
    await expect(page.getByTestId("life-note-input")).toBeVisible();
    await expect(page.getByTestId("life-photo-picker")).toBeVisible();
    await expect(page.getByText("WHY HERE?")).toBeVisible();
    await expect(page.getByTestId("specimen-flip-switch")).toBeVisible();
    await page.getByTestId("specimen-flip-toggle-back").click();
    await expect(card).toHaveAttribute("data-flipped", "false");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("binder thumbnails fill the media frame edge to edge", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?view=species");
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    for (const id of ["emperor-penguin", "snowy-owl", "bald-eagle", "atlantic-puffin"]) {
      await page.getByTestId("binder-species-search").fill("");
      await assertFullBleedThumb(page, id);
    }
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 375, height: 812 });
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("legacy binder and life-list links land on Species", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?view=binder");
    await expect(page.getByTestId("atlas-view-species")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("atlas-binder-view")).toBeVisible();
    await expect(page).toHaveURL(/\/atlas\?view=species$/);

    await page.goto("/atlas?view=lifelist");
    await expect(page.getByTestId("atlas-view-species")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/atlas\?view=species&filter=seen/);

    await page.goto("/atlas?view=life-list");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/atlas\?view=species&filter=seen/);

    await page.goto("/atlas?tab=life-list");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/atlas\?view=species&filter=seen/);

    await page.goto("/atlas?tab=binder");
    await expect(page.getByTestId("atlas-view-species")).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/\/atlas\?view=species$/);

    await page.goto("/atlas?view=species&filter=seen");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toContainText("Seen IRL ·");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("scan and profile Life List links open Species Seen IRL", async ({ page }) => {
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/scan");
    await page.getByTestId("bio-scan-life-list").click();
    await expect(page).toHaveURL(/\/atlas\?view=species&filter=seen/);
    await expect(page.getByTestId("atlas-view-species")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");

    await page.goto("/profile");
    await page.getByTestId("profile-life-list-link").click();
    await expect(page).toHaveURL(/\/atlas\?view=species&filter=seen/);
    await expect(page.getByTestId("binder-filter-seen-in-real-life")).toHaveAttribute("aria-pressed", "true");
    expect(await overflowWidth(page)).toBeLessThanOrEqual(1);
  });

  test("jaguar 3D card keeps a single inset rotate badge", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    });
    await seed(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/atlas?view=species");
    await page.getByTestId("binder-species-search").fill("Jaguar");
    await page.getByTestId("binder-card-jaguar").click();
    await expect(page.getByTestId("specimen-flip-card")).toBeVisible();
    const badge = page.getByTestId("specimen-rotate-badge");
    await expect(badge).toBeVisible();
    await expect(page.getByText(/drag to rotate/i)).toHaveCount(1);
    const inset = await page.getByTestId("specimen-plate-stage").evaluate((stage) => {
      const mark = stage.querySelector("[data-testid='specimen-rotate-badge']");
      if (!(mark instanceof HTMLElement)) return null;
      const stageBox = stage.getBoundingClientRect();
      const badgeBox = mark.getBoundingClientRect();
      return {
        bottom: stageBox.bottom - badgeBox.bottom,
        left: badgeBox.left - stageBox.left,
      };
    });
    expect(inset).toBeTruthy();
    expect(inset!.bottom).toBeGreaterThanOrEqual(8);
    expect(inset!.left).toBeGreaterThanOrEqual(8);
  });
});
