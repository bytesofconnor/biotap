import { expect, test, type Page } from "./biotap-test";

async function seedFresh(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("biotap:v1:tutorialDone", "1");
    window.localStorage.removeItem("biotap:v1:deepTime");
    window.localStorage.removeItem("biotap:v1:deepTimeProgress");
    window.localStorage.removeItem("biotap:v1:fossilShelf");
  });
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(overflow).toBeFalsy();
}

test.describe("Deep Time Lost Worlds", () => {
  test("plays one guess-and-reveal loop from the home card", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByTestId("home-deep-time-card")).toBeVisible();
    await page.getByTestId("home-deep-time-card").click();
    await expect(page.getByTestId("deep-time-hub")).toBeVisible();
    await page.getByTestId("deep-time-daily-card").click();
    await expect(page.getByTestId("deep-time-specimen")).toBeVisible();
    await expect(page.getByTestId("specimen-cutout-plate")).toBeVisible();
    await expect(page.getByTestId("deep-time-profile")).toBeVisible();
    await page.getByRole("button", { name: "See the ancient Earth →" }).click();
    await expect(page.getByTestId("deep-time-guess")).toBeVisible();
    await expect(page.getByTestId("deep-time-globe")).toBeVisible();
    await page.getByTestId("deep-time-globe").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("deep-time-reveal")).toBeVisible();
    await expect(page.getByTestId("deep-time-profile")).toBeVisible();
    await expect(page.getByText("What we know:")).toBeVisible();
    await page.getByRole("button", { name: /See the/ }).click();
    await expect(page.getByTestId("deep-time-plates")).toBeVisible();
    await expect(page.getByText("Why are the fossils there?")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });

  test("practice packs and fossil shelf stay reachable at 360 px", async ({ page }) => {
    await seedFresh(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/deep-time");
    await expect(page.getByTestId("deep-time-pack-dinosaurs")).toBeVisible();
    await expect(page.getByTestId("deep-time-pack-recent")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.goto("/deep-time/shelf");
    await expect(page.getByTestId("fossil-shelf")).toBeVisible();
    await assertNoHorizontalOverflow(page);
  });
});
