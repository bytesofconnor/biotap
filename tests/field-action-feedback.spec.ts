import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const BLOCKING = new Set(["serious", "critical", "moderate"]);

async function expectNoBlockingViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter((violation) => BLOCKING.has(violation.impact ?? ""));
  expect(blocking, `${label}: ${blocking.map((item) => `${item.id} (${item.nodes.length})`).join(", ")}`).toEqual([]);
}

test.describe("branded action feedback", () => {
  test("copies an invite, confirms delete in coral, and keeps the toast after redirect", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/groups");
    await page.getByLabel("Group name").fill("Moss Circle");
    await page.getByRole("button", { name: "Create free group" }).click();
    await expect(page.getByRole("heading", { name: "Moss Circle" })).toBeVisible();

    const copy = page.getByRole("button", { name: "Copy invite link" });
    await expect(copy).toHaveCSS("cursor", "pointer");
    const copyBox = await copy.boundingBox();
    expect(copyBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    await copy.click();
    await expect(page.getByTestId("field-toast")).toContainText("Invite link copied");
    await expect(page.getByRole("button", { name: "Invite copied" })).toBeVisible();

    await page.getByRole("button", { name: "Delete group" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete this group?" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveCSS("opacity", "1");
    const confirm = page.getByRole("button", { name: "Delete this group" });
    await expect(confirm).toHaveClass(/field-action-btn-destructive/);
    await expect(confirm).toHaveCSS("background-color", "rgb(224, 122, 106)");
    await expect(confirm.locator(".field-action-btn-label")).toHaveCSS("color", "rgb(26, 12, 10)");
    await expectNoBlockingViolations(page, "delete group dialog");
    await confirm.click();
    await expect(page).toHaveURL(/\/groups$/);
    await expect(page.getByTestId("field-toast")).toContainText("Group deleted");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("saves a Field Dossier and exports a backup with unmistakable confirmation", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/profile");
    await page.getByTestId("edit-field-dossier").click();
    await page.getByLabel("Display name").fill("Canopy Reader");
    await page.getByRole("button", { name: "Save Field Dossier" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Canopy Reader");
    await expect(page.getByTestId("field-toast")).toContainText("Field Dossier saved");

    await page.getByRole("button", { name: "Export JSON" }).click();
    await expect(page.getByTestId("field-toast")).toContainText("Backup downloaded");
    await expectNoBlockingViolations(page, "profile after save");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
