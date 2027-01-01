import { test, expect } from "@playwright/test";
import type { Locator } from "@playwright/test";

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

test("landing disclosure follows visual keyboard order and does not capture Escape outside navigation", async ({ page, browserName }, testInfo) => {
  test.setTimeout(90_000);
  // The Windows WebKit runner skips anchors with both Tab and Option+Tab,
  // even in plain HTML. Verify source/AX order and focus/keyboard activation
  // there; exercise real sequential Tab/Shift+Tab in Chromium and Firefox.
  const advance = async (target: Locator, backwards = false) => {
    if (browserName === "webkit") await target.focus();
    else await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
    await expect(target).toBeFocused();
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?navigation_qa=order");
    const nav = page.locator("nav").first();
    const brand = nav.getByRole("link", { name: /StellarCade Logo/i });
    const menu = nav.getByRole("button", { name: "Menu" });
    const launch = nav.getByRole("link", { name: "Launch app" });
    const sections = ["Fairness", "Platforms", "FAQ", "Docs"].map(name => nav.getByRole("link", { name, exact: true }));
    const hero = page.getByRole("main").getByRole("link", { name: "View source" });
    const visibleOrder = () => nav.evaluate(element => [...element.querySelectorAll("a,button")]
      .filter(el => el.getClientRects().length)
      .map(el => el.getAttribute("href") ?? el.getAttribute("aria-label")));
    for (const zoom of [100, 200]) {
      const style = zoom === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await brand.focus();
      if (width < 720) {
        for (const link of sections) await expect(link).toHaveCount(0);
        expect(await visibleOrder()).toEqual(["/", "/app", "Menu"]);
        await advance(launch);
        await advance(menu);
        await page.keyboard.press("Enter");
        await expect(menu).toHaveAttribute("aria-expanded", "true");
        const tree = await nav.ariaSnapshot();
        expect(tree.indexOf('button "Menu"')).toBeLessThan(tree.indexOf('link "Fairness"'));
        expect(await visibleOrder()).toEqual(["/", "/app", "Menu", "#fairness", "#platforms", "#faq", "https://docs.stellarcade.xyz"]);
        for (const link of sections) {
          await expect(link).toHaveCount(1);
          await expect(link).toHaveCSS("font-size", zoom === 200 ? "26px" : "13px");
          await advance(link);
        }
        await advance(sections[2], true);
        await expect.poll(() => nav.evaluate(element => {
          const shown = [...element.querySelectorAll("a,button")].filter(el => el.getClientRects().length);
          const rects = shown.map(el => el.getBoundingClientRect());
          const box = element.getBoundingClientRect();
          return rects.every(r => r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1);
        })).toBe(true);
        await nav.screenshot({ path: testInfo.outputPath(`disclosure-${width}-${zoom}.png`) });
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await expect(menu).toHaveAttribute("aria-expanded", "false");
        await page.keyboard.press("Space");
        await expect(menu).toHaveAttribute("aria-expanded", "true");
        for (const link of sections) {
          await advance(link);
        }
        await advance(hero);
        await expect(menu).toHaveAttribute("aria-expanded", "false");
        await page.keyboard.press("Escape");
        await expect(hero).toBeFocused();
      } else {
        await expect(menu).toHaveCount(0);
        expect(await visibleOrder()).toEqual(["/", "#fairness", "#platforms", "#faq", "https://docs.stellarcade.xyz", "/app"]);
        for (const link of sections) await expect(link).toHaveCSS("font-size", zoom === 200 ? "26px" : "13px");
        for (const link of [...sections, launch]) {
          await expect(link).toHaveCount(1);
          await advance(link);
        }
        await nav.screenshot({ path: testInfo.outputPath(`disclosure-${width}-${zoom}.png`) });
        await advance(hero);
      }
      await expect.poll(() => nav.evaluate(element => {
        const box = element.getBoundingClientRect();
        const visible = [...element.querySelectorAll("a,button")].filter(el => el.getClientRects().length);
        return visible.every(el => {
          const r = el.getBoundingClientRect();
          return r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
        });
      })).toBe(true);
      await expect(page).toHaveURL(/\?navigation_qa=order$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      if (style) await style.evaluate(el => el.remove());
    }
  }
});

test("landing navigation keeps a reachable focus target when the responsive disclosure changes", async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/?navigation_qa=resize");
  const nav = page.locator("nav").first();
  const menu = nav.getByRole("button", { name: "Menu" });
  const faq = nav.getByRole("link", { name: "FAQ", exact: true });
  await menu.focus();
  await page.keyboard.press("Enter");
  await faq.focus();
  await expect(faq).toBeFocused();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(menu).toHaveCount(0);
  await expect(nav.locator('button[aria-controls="landing-navigation-sections"]')).toHaveAttribute("aria-expanded", "false");
  await expect(faq).toBeFocused();
  await expect(faq).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  const fairness = nav.getByRole("link", { name: "Fairness", exact: true });
  if (browserName === "webkit") await fairness.focus();
  else await page.keyboard.press("Tab");
  await expect(fairness).toBeFocused();
  await page.getByRole("main").getByRole("link", { name: "View source" }).focus();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.getByRole("main").getByRole("link", { name: "View source" })).toBeFocused();
  await expect(page).toHaveURL(/\?navigation_qa=resize$/);
});
