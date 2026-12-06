import { test, expect } from "@playwright/test";

test.describe("Web Portal Core E2E & RBAC Flows (HBV2-35)", () => {
  test("Unauthenticated user accessing /admin/dashboard is redirected to /login", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("Unauthenticated user accessing /reception is redirected to /login", async ({ page }) => {
    await page.goto("/reception");
    await expect(page).toHaveURL(/\/login/);
  });
});
