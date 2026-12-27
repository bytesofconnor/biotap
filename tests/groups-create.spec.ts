import { expect, test, type Page } from "@playwright/test";

async function dismissGooglePrompt(page: Page) {
  const notNow = page.getByRole("button", { name: "Not now" });
  if (await notNow.count()) await notNow.click();
}

async function createGroup(page: Page, name: string) {
  await page.getByLabel("Group name").fill(name);
  await page.getByRole("button", { name: "Create free group" }).click();
}

test.describe("groups creation", () => {
  for (const viewport of [
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ] as const) {
    test(`creates a group, lands on its page, and rejects duplicates at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/groups");
      await dismissGooglePrompt(page);

      const create = page.getByRole("button", { name: "Create free group" });
      await expect(create).toBeVisible();
      const box = await create.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);

      await createGroup(page, "ccc");
      await expect(page).toHaveURL(/\/groups\/[A-Z0-9]{8}\?created=1$/);
      await expect(page.getByTestId("field-toast")).toContainText("Group created");
      await expect(page.getByText("Group created").first()).toBeVisible();
      await expect(page.getByRole("heading", { name: "ccc" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Copy invite link" })).toBeVisible();

      await page.reload();
      await expect(page.getByRole("heading", { name: "ccc" })).toBeVisible();
      await expect(page.getByText("You · owner")).toBeVisible();

      await page.getByRole("link", { name: "← All groups" }).click();
      await expect(page).toHaveURL(/\/groups$/);
      await expect(page.getByRole("link", { name: /ccc/ })).toBeVisible();

      await page.getByLabel("Group name").fill(" CCC ");
      await page.getByRole("button", { name: "Create free group" }).click();
      await expect(page.locator("#group-create-error")).toContainText('A group named "ccc" already exists.');
      await expect(page.getByRole("link", { name: "Open existing group" })).toBeVisible();
      await expect(page).toHaveURL(/\/groups$/);

      const stored = await page.evaluate(() => JSON.parse(window.localStorage.getItem("biotap:v1:groups") ?? "[]"));
      expect(stored).toHaveLength(1);
    });
  }

  test("creates Field Crew, joins from another player key, and reports empty-name errors", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/groups");
    await dismissGooglePrompt(page);

    await page.getByLabel("Group name").fill("");
    await page.getByRole("button", { name: "Create free group" }).click();
    await expect(page.locator("#group-create-error")).toHaveText("Enter a group name.");

    await createGroup(page, "Field Crew");
    await expect(page.getByTestId("field-toast")).toContainText("Group created");
    await expect(page.getByText("Group created").first()).toBeVisible();
    const invite = await page.locator("p.tnum.mt-1").innerText();

    await page.evaluate(() => {
      window.localStorage.setItem("biotap:v1:player", "second-naturalist");
    });
    await page.goto("/groups");
    await dismissGooglePrompt(page);
    await page.getByLabel("Invite code").fill("nope");
    await page.getByRole("button", { name: "Join group" }).click();
    await expect(page.locator("#group-join-error")).toHaveText("Enter a valid 8-character invite code.");

    await page.getByLabel("Invite code").fill(invite);
    await page.getByRole("button", { name: "Join group" }).click();
    await expect(page).toHaveURL(new RegExp(`/groups/${invite}\\?joined=1$`));
    await expect(page.getByTestId("field-toast")).toContainText("You joined this group");
    await expect(page.getByText("You joined this group").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Field Crew" })).toBeVisible();
  });
});
