import { expect, test } from "@playwright/test";

test("home shows Nightrow branding and typed search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Nightrow" })).toBeVisible();
  await expect(page.getByPlaceholder(/title, or what it feels like/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Open films" })).toBeVisible();
});

test("typed search works when the mic is blocked", async ({ page, context }) => {
  await context.clearPermissions();
  await page.goto("/");
  const box = page.getByPlaceholder(/title, or what it feels like/i);
  await box.fill("Big Buck Bunny");
  await box.press("Enter");
  await expect(page).toHaveURL(/q=Big/);
  await expect(page.getByText("Big Buck Bunny").first()).toBeVisible();
});
