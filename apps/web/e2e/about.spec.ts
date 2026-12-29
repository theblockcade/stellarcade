import { test, expect } from "@playwright/test";

test.describe("About Page (/about)", () => {
  test("loads about page and displays four repository architecture breakdown", async ({ page }) => {
    await page.goto("/about");

    // Scope to the one accessible main, not a hidden React stream segment.
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main).toBeVisible();
    await expect(main.getByRole("heading", { level: 1, name: "About StellarCade" })).toBeVisible();
    const scope = main.getByRole("region", { name: "Testnet and service readiness" });
    await expect(scope).toBeVisible();
    await expect(scope).toContainText("no monetary value");
    await expect(scope).toContainText("not guaranteed");
    await expect(scope.getByRole("link", { name: "View service incident" })).toHaveAttribute("href", "https://github.com/theblockcade/stellarcade/issues/1890");
    await expect(main.getByText(/instant settlement|guarantees trustless fairness/i)).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "The StellarCade Family Repositories" })).toBeVisible();
    for (const repo of ["stellarcade", "stellarcade-sdk", "stellarcade-arbiter", "stellarcade-bot"]) {
      const link = main.getByRole("link", { name: `github.com/theblockcade/${repo}`, exact: true });
      await expect(link).toHaveCount(1);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", `https://github.com/theblockcade/${repo}`);
    }
  });

  test("keeps the readiness disclosure and repository references readable across widths", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/about");
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    const scope = main.getByRole("region", { name: "Testnet and service readiness" });
    await expect(scope).toBeVisible();
    await expect(scope.getByRole("link", { name: "View service incident" })).toBeVisible();
    await expect(scope.getByRole("link", { name: "About Stellar Testnet" })).toBeVisible();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(scope).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});
