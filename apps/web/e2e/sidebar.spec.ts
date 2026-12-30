import { test, expect } from "@playwright/test";

test("dashboard mobile navigation closes, returns focus and fits enlarged text", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
    // The trigger remains visually present while a mobile modal makes it inert.
    // Exclude staged hidden SSR markup but retain its live aria-expanded state.
    const trigger = page.locator("[data-sidebar=trigger]:visible");
    await expect(trigger).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Toggle Sidebar", exact: true })).toHaveCount(1);
    await expect(trigger).toHaveAccessibleName("Toggle Sidebar");
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");

    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Dashboard navigation" });
      await expect(dialog).toBeVisible();
      const nav = dialog.getByRole("navigation", { name: "Primary dashboard" });
      await expect(nav).toHaveCount(1);
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      const close = dialog.getByRole("button", { name: "Close navigation" });
      await expect(close).toBeVisible();
      await expect.poll(async () => {
        const box = await dialog.boundingBox();
        return !!box && box.x >= -1 && box.x + box.width <= width + 1;
      }).toBe(true);
      const box = await close.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await expect(nav.getByTestId("app-sidebar-link-settings")).toHaveAttribute("aria-current", "page");
      const clipped = await nav.locator("[data-sidebar-label]").evaluateAll((labels) =>
        labels.filter((label) => label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1).length,
      );
      expect(clipped).toBe(0);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");

      await trigger.click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Close navigation" }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.click();
      await dialog.getByTestId("app-sidebar-link-settings").click();
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/settings$/);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");

      await trigger.click();
      await dialog.getByTestId("app-sidebar-link-profile").click();
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/profile$/);
      await page.goto("/settings");
      await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
      if (zoom === 100) {
        await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
        await trigger.click();
        await expect(dialog).toBeVisible();
        await page.setViewportSize({ width: 768, height: 900 });
        await expect(dialog).toBeHidden();
        await page.setViewportSize({ width, height: 900 });
        await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
      }
    }
  }
});

test("dashboard desktop navigation labels wrap and collapsed icons remain named", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Primary dashboard" });
    const trigger = page.getByRole("button", { name: "Toggle Sidebar", exact: true });
    await expect(trigger).toHaveCount(1);
    await expect(trigger).toHaveAccessibleName("Toggle Sidebar");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect.poll(async () =>
        nav.locator("[data-sidebar-label]").evaluateAll((labels) =>
          labels.filter((label) => label.scrollWidth > label.clientWidth + 1 || label.scrollHeight > label.clientHeight + 1).length,
        ),
      ).toBe(0);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const settings = nav.getByTestId("app-sidebar-link-settings");
      await expect(settings).toHaveAccessibleName("Settings");
      await expect(settings).toHaveAttribute("aria-current", "page");
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(settings).toHaveAccessibleName("Settings");
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    }
  }
});


test("short collapsed desktop rail scrolls with full button hit areas", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 680 });
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
  const trigger = page.getByRole("button", { name: "Toggle Sidebar", exact: true });
    await expect(trigger).toHaveCount(1);
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  for (const zoom of [100, 200]) {
    if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const content = page.locator("[data-sidebar=content]");
    await expect.poll(() => content.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const right = rect.left + element.clientWidth;
      const items = [...element.querySelectorAll("[data-testid^='app-sidebar-link-']")];
      return items.every((item) => {
        const button = item.getBoundingClientRect();
        return button.width >= 44 && button.height >= 44 && button.left >= rect.left + 2 && button.right <= right - 2;
      });
    })).toBe(true);
    await content.evaluate((element) => { element.scrollTop = 0; });
    await content.hover();
    await page.mouse.wheel(0, 1000);
    await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    const settings = page.getByTestId("app-sidebar-link-settings");
    await settings.focus();
    await expect(settings).toBeFocused();
    await expect(settings).toHaveAccessibleName("Settings");
  }
});
