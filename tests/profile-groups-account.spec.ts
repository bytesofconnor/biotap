import { expect, test } from "@playwright/test";

test.describe("profile customization and group management", () => {
  test("edits the Field Dossier and keeps Account and Data usable at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Naturalist");
    await page.getByTestId("edit-field-dossier").click();
    await expect(page.getByRole("dialog", { name: "Edit Field Dossier" })).toBeVisible();
    await page.getByLabel("Display name").fill("Canopy Reader");
    await page.getByLabel("Field title").fill("Watches the dawn chorus");
    await page.getByLabel("Home realm").selectOption("Nearctic");
    await page.getByLabel("Favorite taxon").selectOption("Birds");
    await page.getByRole("button", { name: "Classic Field Emblem" }).click();
    await page.getByRole("button", { name: "owl emblem" }).click();
    await page.getByRole("button", { name: "moss accent" }).click();
    await page.getByRole("button", { name: "Save Field Dossier" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Canopy Reader");
    await expect(page.getByText("Watches the dawn chorus")).toBeVisible();
    await expect(page.getByText("Nearctic · Birds")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Account & Data" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Export JSON" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.setViewportSize({ width: 768, height: 1024 });
    const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(tabletOverflow).toBeLessThanOrEqual(1);
  });

  test("creates, edits, and deletes a group at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/groups");
    await page.getByLabel("Group name").fill("Night Herons");
    await page.getByLabel("Motto").fill("Listen after dusk");
    await page.getByRole("button", { name: "heron emblem" }).click();
    await page.getByRole("button", { name: "Create free group" }).click();
    await expect(page.getByRole("heading", { name: "Night Herons" })).toBeVisible();
    await expect(page.getByText("Listen after dusk")).toBeVisible();
    await page.getByRole("button", { name: "Edit group" }).click();
    await page.getByLabel("Group name").fill("Dawn Herons");
    await page.getByRole("button", { name: "Save group" }).click();
    await expect(page.getByRole("heading", { name: "Dawn Herons" })).toBeVisible();
    await page.getByRole("button", { name: "Leave group" }).click();
    await expect(page.getByRole("dialog", { name: "Leave this group?" })).toBeVisible();
    await page.getByRole("button", { name: "Leave this group" }).click();
    await expect(page).toHaveURL(/\/groups$/);
    await expect(page.getByTestId("field-toast")).toContainText("Left group");
    await expect(page.getByText("No groups yet.")).toBeVisible();

    await page.getByLabel("Group name").fill("Ridge Crew");
    await page.getByRole("button", { name: "Create free group" }).click();
    await expect(page.getByRole("heading", { name: "Ridge Crew" })).toBeVisible();
    await page.getByRole("button", { name: "Delete group" }).click();
    await expect(page.getByRole("dialog", { name: "Delete this group?" })).toBeVisible();
    const confirmDelete = page.getByRole("button", { name: "Delete this group" });
    await expect(confirmDelete).toHaveCSS("cursor", "pointer");
    await confirmDelete.click();
    await expect(page).toHaveURL(/\/groups$/);
    await expect(page.getByTestId("field-toast")).toContainText("Group deleted");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
