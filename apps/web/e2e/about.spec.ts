import { test, expect } from "@playwright/test";

test.describe("About Page (/about)", () => {
  test("loads about page and displays four repository architecture breakdown", async ({ page }) => {
    await page.goto("/about");

    // Scope to the one accessible main, not a hidden React stream segment.
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main).toBeVisible();
    await expect(main.getByRole("heading", { level: 1, name: "About StellarCade" })).toBeVisible();
    await expect(main.getByRole("heading", { name: "The StellarCade Family Repositories" })).toBeVisible();
    for (const repo of ["stellarcade", "stellarcade-sdk", "stellarcade-arbiter", "stellarcade-bot"]) {
      const link = main.getByRole("link", { name: `github.com/theblockcade/${repo}`, exact: true });
      await expect(link).toHaveCount(1);
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", `https://github.com/theblockcade/${repo}`);
    }
  });
});
