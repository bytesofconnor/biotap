import { expect, type Page } from "@playwright/test";

/** The calendar opens on the current month, which has no past day on the 1st. */
export async function firstUnplayedPastDay(page: Page) {
  const calendar = page.getByTestId("archive-calendar");
  await expect(calendar).toBeVisible();
  await expect(calendar.getByRole("grid")).toBeVisible();
  const pastDay = page.getByRole("button", { name: /unplayed past day/i }).first();
  if ((await pastDay.count()) === 0) {
    await calendar.getByRole("button", { name: "Previous month" }).click();
    await expect(calendar.getByRole("grid")).toBeVisible();
  }
  await expect(pastDay).toBeVisible();
  return pastDay;
}
