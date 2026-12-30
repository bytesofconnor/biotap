import { expect, test, type Page } from "./biotap-test";
import { connectionsPuzzleForDate } from "../src/domain/connections";
import { todayIso } from "../src/domain/daily";

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.setItem(
      "biotap:v1:settings",
      JSON.stringify({
        muted: true,
        tapToConfirm: false,
        holdToPlace: false,
        dragGuardMs: 0,
        pinchGuardMs: 0,
        inertiaSensitivity: 0.7,
        startOnTodaysGlobe: false,
      }),
    );
    if (!window.sessionStorage.getItem("biotap:ux-polish-seeded")) {
      window.localStorage.removeItem("biotap:v1:connections");
      window.localStorage.removeItem("biotap:v1:cousinsRuns");
      window.localStorage.removeItem("biotap:v1:cousinsProgress");
      window.localStorage.setItem("biotap:v1:cousinsRulesSeen", "1");
      window.localStorage.removeItem("biotap:v1:transect");
      window.localStorage.removeItem("biotap:v1:transectProgress");
      window.sessionStorage.setItem("biotap:ux-polish-seeded", "1");
    }
  });
}

test.describe("game UX polish", () => {
  test("connections keeps progress, avoids double submit, and offers the next daily mode", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/connections");
    await expect(page.getByTestId("connections-progress")).toHaveText("Groups found 0/3");
    await expect(page.getByTestId("connections-selected-count")).toHaveText("0/3 selected");

    const puzzle = connectionsPuzzleForDate(todayIso());
    const easy = puzzle.groups[0]!;
    const mid = puzzle.groups[1]!;
    await page.getByTestId(`connections-tile-${easy.speciesIds[0]}`).click();
    await page.getByTestId(`connections-tile-${easy.speciesIds[1]}`).click();
    await page.getByTestId(`connections-tile-${mid.speciesIds[0]}`).click();
    await expect(page.getByTestId("connections-selected-count")).toHaveText("3/3 selected");

    const gridBefore = await page.getByTestId("connections-grid").boundingBox();
    await page.getByTestId("connections-submit").dblclick();
    await expect(page.getByTestId("connections-toast")).toHaveText("One away!");
    await expect(page.getByLabel("2 mistakes remaining")).toBeVisible();
    await expect(page.getByTestId("connections-submit")).toBeDisabled();
    const gridAfter = await page.getByTestId("connections-grid").boundingBox();
    expect(Math.abs((gridAfter?.y ?? 0) - (gridBefore?.y ?? 0))).toBeLessThan(80);

    await page.reload();
    await expect(page.getByLabel("2 mistakes remaining")).toBeVisible();
    await expect(page.getByTestId("connections-selected-count")).toHaveText("3/3 selected");

    await page.getByTestId("connections-deselect").click();
    for (const group of puzzle.groups.slice(0, 2)) {
      for (const id of group.speciesIds) {
        await page.getByTestId(`connections-tile-${id}`).click();
      }
      await page.getByTestId("connections-submit").click();
    }
    await expect(page.getByTestId("connections-result")).toBeVisible();
    await expect(page.getByTestId("play-next-daily")).toHaveAttribute("href", "/cousins");
  });

  test("cousins restores an in-progress daily face-off and shows a swivel hint", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("biotap:e2e:specimens3d", "1");
    });
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/cousins");
    await expect(page.getByTestId("cousins-game")).toBeVisible();
    await expect(page.getByTestId("cousins-swivel-hint").first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText("Drag to rotate").first()).toBeVisible();
    await expect(page.getByTestId("cousins-hook")).not.toHaveClass(/rounded-full/);
    const cousinsBox = await page.getByTestId("cousins-choice-cousins").boundingBox();
    const twinsBox = await page.getByTestId("cousins-choice-twins").boundingBox();
    expect(Math.abs((cousinsBox?.height ?? 0) - (twinsBox?.height ?? 0))).toBeLessThan(1);
    await page.locator("[data-testid^='cousins-turntable-']").first().click();
    await expect(page.getByTestId("cousins-inspect-sheet")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Mystery specimen" })).toBeVisible();
    await page.getByTestId("cousins-inspect-close").click();
    await expect(page.getByTestId("cousins-inspect-sheet")).toHaveCount(0);
    await page.getByTestId("cousins-choice-cousins").click();
    await expect(page.getByTestId("cousins-reveal")).toBeVisible();
    await expect(page.getByTestId("cousins-cladogram")).toBeVisible();
    await expect(page.getByTestId("cousins-reveal")).toContainText(/Close family|Distant branches/);
    await page.reload();
    await expect(page.getByTestId("cousins-reveal")).toBeVisible();
    await expect(page.getByTestId("cousins-progress")).toHaveText("1 / 5");
  });

  test("transect restores a locked round and keeps placement controls on screen", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/transect");
    await expect(page.getByTestId("earth-column")).toBeVisible();
    await page.getByTestId("transect-zone-coast-wetlands").click();
    await page.getByTestId("transect-lock").click();
    await expect(page.getByTestId("transect-reveal")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("transect-reveal")).toBeVisible();
    await expect(page.getByTestId("transect-round-score")).toContainText("/100");
    const nextBox = await page.getByTestId("transect-next").boundingBox();
    expect((nextBox?.y ?? 0) + (nextBox?.height ?? 0)).toBeLessThanOrEqual(845);
  });

  test("home hub reflects field-mode progress and desktop nav includes Relatives", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Relatives" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Play today’s grid/ })).toBeVisible();
  });
});
