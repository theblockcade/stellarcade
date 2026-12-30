import { expect, test } from "@playwright/test";

test("guest command palette traps focus, restores opener, searches correctly and adapts to each viewport", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.goto("/games");
    const trigger = page.getByRole("button", { name: /Open command palette/ });
    await expect(trigger).toHaveCount(1);
    const triggerBox = await trigger.boundingBox();
    if (width < 1024) {
      expect(triggerBox!.width).toBeGreaterThanOrEqual(44);
      expect(triggerBox!.height).toBeGreaterThanOrEqual(44);
    }
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Command palette" });
    await expect(dialog).toHaveCount(1);
    const input = dialog.getByRole("combobox", { name: "Search commands" });
    const close = dialog.getByRole("button", { name: "Close command palette" });
    await expect(input).toBeFocused();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect.poll(() => dialog.evaluate(element => getComputedStyle(element).animationName)).toBe("none");
    await expect.poll(async () => {
      const box = await close.boundingBox();
      return !!box && box.width >= 44 && box.height >= 44;
    }).toBe(true);
    await expect.poll(async () => {
      const b = await dialog.boundingBox();
      return !!b && b.x >= -1 && b.x + b.width <= width + 1 && b.y >= -1 && b.y + b.height <= (width === 320 ? 568 : 844) + 1;
    }).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    for (const key of ["Tab", "Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      await expect.poll(() => dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
    }
    await input.focus();
    if (width === 320) {
      const options = dialog.getByRole("option");
      for (let index = 1, count = await options.count(); index < count; index++) await input.press("ArrowDown");
      const last = options.last();
      await expect(last).toHaveAttribute("aria-selected", "true");
      await expect(input).toHaveAttribute("aria-activedescendant", (await last.getAttribute("id"))!);
      await expect.poll(() => last.evaluate(element => {
        const pane = element.closest("ul")!.parentElement!;
        const row = element.getBoundingClientRect(), visible = pane.getBoundingClientRect();
        return pane.scrollTop > 0 && row.top >= visible.top - 1 && row.bottom <= visible.bottom + 1;
      })).toBe(true);
    }
    await input.fill("Signal Run");
    const result = dialog.getByTestId("command-palette-item-play-signal-run");
    await expect(result).toBeVisible();
    await expect(dialog.getByRole("option").first()).toHaveText(/Play Signal Run/);
    await expect(result).toHaveAttribute("aria-selected", "true");
    await expect(input).toHaveAttribute("aria-activedescendant", (await result.getAttribute("id"))!);
    await input.fill("tttttttttttttttttt");
    await expect(dialog.getByTestId("command-palette-empty")).toBeVisible();
    await expect(input).not.toHaveAttribute("aria-activedescendant");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await close.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});

test("guest game can be opened by keyboard search from the Arena", async ({ page }) => {
  await page.goto("/games");
  const trigger = page.getByRole("button", { name: /Open command palette/ });
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: "Search commands" });
  await expect(input).toBeFocused();
  await input.fill("Signal Run");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/play\/signal-run$/);
  await expect(page.getByRole("group", { name: "5 by 5 route board" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Command palette" })).toHaveCount(0);
});

test.describe("touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("mobile visitor can open search and select the guest game", async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "Playwright Firefox does not support touch tap");
    await page.goto("/games");
    await page.getByRole("button", { name: "Open command palette", exact: true }).tap();
    const input = page.getByRole("combobox", { name: "Search commands" });
    await expect(input).toBeFocused();
    await input.fill("Signal Run");
    await page.getByTestId("command-palette-item-play-signal-run").tap();
    await expect(page).toHaveURL(/\/play\/signal-run$/);
    await expect(page.getByRole("group", { name: "5 by 5 route board" })).toBeVisible();
  });
});
