import { test, expect, type Page } from "@playwright/test";

const missing = "/not-a-real-page-recovery-qa";

type TextHistory = { heading: string[]; graphic: string[] };
type ObservedWindow = Window & { __notFoundTextHistory: TextHistory };

async function observeTextBeforeHydration(page: Page) {
  await page.addInitScript(() => {
    const history: TextHistory = { heading: [], graphic: [] };
    (window as ObservedWindow).__notFoundTextHistory = history;
    const append = (values: string[], value: string | null | undefined) => {
      if (value && values.at(-1) !== value) values.push(value);
    };
    const collect = () => {
      append(history.heading, document.getElementById("not-found-heading")?.textContent);
      const digits = document.querySelectorAll("[data-not-found-code] .tabular-nums");
      append(history.graphic, digits[digits.length - 1]?.textContent);
    };
    new MutationObserver(collect).observe(document, { subtree: true, childList: true, characterData: true });
    collect();
  });
}
const readTextHistory = (page: Page) => page.evaluate(() => (window as ObservedWindow).__notFoundTextHistory);

test("missing page reflows with a stable heading and usable recovery links", async ({ page, baseURL, browserName }, testInfo) => {
  test.setTimeout(120_000);
  const origin = new URL(baseURL!).origin;
  const blocked: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin && !url.pathname.startsWith("/api/") && request.method() === "GET") return route.continue();
    blocked.push(url.href);
    return route.abort();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await observeTextBeforeHydration(page);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    const response = await page.goto(missing);
    expect(response?.status()).toBe(404);
    const main = page.getByRole("main", { name: "Page not found" });
    const heading = main.getByRole("heading", { level: 1, name: "Page not found" });
    const graphic = main.locator("[data-not-found-code]");
    const links = main.getByRole("link");
    await expect(main).toHaveCount(1);
    await expect(heading).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(graphic).toHaveAttribute("aria-hidden", "true");
    // Preserve the original display-face numeral even after it stops being an h1.
    expect(await graphic.evaluate(el => getComputedStyle(el).fontFamily)).toBe(await heading.evaluate(el => getComputedStyle(el).fontFamily));
    await expect(graphic.locator(".tabular-nums").last()).toHaveText("404");
    // Observe the full 700ms decorative animation window (rather than only
    // checking a string before it starts or after it settles).
    await page.waitForTimeout(900);
    expect(await readTextHistory(page)).toEqual({ heading: ["Page not found"], graphic: ["404"] });
    await expect(links).toHaveText(["Go home", "Browse games"]);
    await expect(links.nth(0)).toHaveAttribute("href", "/");
    await expect(links.nth(1)).toHaveAttribute("href", "/games");
    const sizes = () => main.locator("h1, a").evaluateAll(elements => elements.map(el => parseFloat(getComputedStyle(el).fontSize)));
    const normal = await sizes();
    for (const textSize of [100, 200]) {
      const largeText = textSize === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await expect.poll(sizes).toEqual(normal.map(size => size * textSize / 100));
      await expect.poll(() => main.evaluate(el => {
        const elements = [el, ...el.querySelectorAll("h1, p, a, [data-not-found-code]")];
        return elements.every(node => {
          const b = node.getBoundingClientRect();
          if (b.left < -1 || b.right > innerWidth + 1 || node.scrollWidth > node.clientWidth + 1) return false;
          if (node.tagName === "A" && b.height < 44) return false;
          if (node === el) return true;
          const range = document.createRange();
          range.selectNodeContents(node);
          return [...range.getClientRects()].every(rect => rect.left >= -1 && rect.right <= innerWidth + 1);
        }) && document.documentElement.scrollWidth <= innerWidth + 1;
      })).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`404-${width}-${textSize}.png`), fullPage: true, animations: "disabled" });
      if (largeText) await largeText.evaluate(el => el.remove());
    }
    // This WebKit runner omits anchors from sequential Tab even in plain
    // HTML. Use native link focus and keyboard activation there, while the
    // Chromium and Firefox runs exercise real sequential Tab order.
    if (browserName === "webkit") await links.nth(0).focus();
    else await page.keyboard.press("Tab");
    await expect(links.nth(0)).toBeFocused();
    if (browserName === "webkit") await links.nth(1).focus();
    else await page.keyboard.press("Tab");
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/games$/);
    await expect(page.getByRole("heading", { name: "Games Arena" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Play Signal Run" })).toBeVisible();
  }
  await page.goto(missing);
  const home = page.getByRole("link", { name: "Go home" });
  if (browserName === "webkit") await home.focus();
  else await page.keyboard.press("Tab");
  await expect(home).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(origin + "/");
  await expect(page.locator("h1").first()).toBeVisible();
  expect(blocked).toEqual([]);
});

test("decorative animation never changes the meaningful heading", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await observeTextBeforeHydration(page);
  const response = await page.goto(missing);
  expect(response?.status()).toBe(404);
  const heading = page.getByRole("heading", { level: 1, name: "Page not found" });
  await expect(heading).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("[data-not-found-code]")).toHaveAttribute("aria-hidden", "true");
  // Non-reduced motion may scramble the decoration, but never the title.
  await expect.poll(async () => (await readTextHistory(page)).graphic.length).toBeGreaterThan(1);
  await expect(page.locator("[data-not-found-code] .tabular-nums").last()).toHaveText("404");
  const history = await readTextHistory(page);
  expect(history.heading).toEqual(["Page not found"]);
  expect(history.graphic[0]).toBe("404");
  expect(history.graphic.at(-1)).toBe("404");
  await expect(heading).toHaveText("Page not found");
});
