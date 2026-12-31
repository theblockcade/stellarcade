import { test, expect } from "@playwright/test";

test.describe("Landing & Navigation", () => {
  test("renders landing page and navigates through primary dashboard routes", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Stellarcade/i);

    // Verify main navigation links
    const sidebar = page.locator("nav");
    await expect(sidebar).toBeVisible();

    // Verify about page directly
    await page.goto("/about");
    await expect(page.locator("h1").first()).toContainText(/About StellarCade/i);

    // Verify verify page directly
    await page.goto("/verify");
    await expect(page.locator("h1").first()).toContainText(/Provable Fairness Verifier/i);

    // Verify cleanup page directly
    await page.goto("/cleanup");
    await expect(page.locator("h1").first()).toContainText(/Cleanup & Reserve Recovery/i);
  });

  test("keeps the development disclosures readable at mobile and desktop widths", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const disclosure = page.getByRole("complementary", { name: "Development status" });
      await expect(disclosure).toBeVisible();
      await expect(disclosure).toContainText("Testnet only");
      await expect(disclosure).toContainText("No published external audit");
      await expect(disclosure).toContainText("Not live-verified here");
      await expect(disclosure.getByRole("link", { name: "Backend incident #1890" })).toBeVisible();
      expect(await disclosure.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(disclosure).toContainText("No real-value funds");
      const menu = page.getByRole("button", { name: "Menu" });
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.getByRole("link", { name: "Fairness", exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        await menu.press("Escape");
        await expect(menu).toHaveAttribute("aria-expanded", "false");
        await expect(menu).toBeFocused();
      }
      const question = page.getByRole("button", { name: /Is this Mainnet/ });
      await question.focus();
      await question.press("Enter");
      await expect(question).toHaveAttribute("aria-expanded", "true");
      await expect(question).toHaveAccessibleName("Is this Mainnet?");
      const answer = page.getByRole("region", { name: "Is this Mainnet?" });
      await expect(answer).toBeVisible();
      await expect(answer).toContainText("Testnet assets have no real monetary value");
      await expect(question).not.toContainText("Testnet assets have no real monetary value");
      await expect(question).toBeFocused();
      await question.press("Space");
      await expect(question).toHaveAttribute("aria-expanded", "false");
      await expect(answer).not.toBeVisible();
      expect(await disclosure.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
  });
});


test("landing section links preserve URL history and move keyboard focus into the destination", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?navigation_qa=keep");
    const nav = page.locator("nav").first();
    const menu = nav.getByRole("button", { name: "Menu" });
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await skip.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?navigation_qa=keep#main$/);
    await expect(page.locator("#main")).toBeFocused();
    if (await menu.isVisible()) await menu.click();
    const faqLink = nav.getByRole("link", { name: "FAQ", exact: true });
    await faqLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?navigation_qa=keep#faq$/);
    const faq = page.getByRole("region", { name: "Frequently asked questions" });
    await expect(faq).toBeFocused();
    await expect(faq.getByRole("heading", { name: "Frequently asked questions" })).toBeInViewport();
    if (await menu.isVisible()) await expect(menu).toHaveAttribute("aria-expanded", "false");
    else await expect(faqLink).toHaveAttribute("aria-current", "location");
    await page.keyboard.press("Tab");
    await expect(faq.getByRole("button", { name: "Is this Mainnet?" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(faq.getByRole("button", { name: "Is this Mainnet?" })).toHaveAttribute("aria-expanded", "true");
    await page.goBack();
    await expect(page).toHaveURL(/\?navigation_qa=keep#main$/);
    await page.goForward();
    await expect(page).toHaveURL(/\?navigation_qa=keep#faq$/);
    // Force a fresh document: a fragment-only URL change would otherwise test
    // same-document navigation rather than loading a shared deep link.
    await page.goto("about:blank");
    await page.goto("/?navigation_qa=keep#platforms");
    await expect(page).toHaveURL(/\?navigation_qa=keep#platforms$/);
    await expect(page.getByRole("heading", { name: "Web application and developer resources." })).toBeInViewport();
    await expect(page.getByRole("region", { name: "Web application and developer resources." })).toHaveAttribute("tabindex", "-1");
  }
});
