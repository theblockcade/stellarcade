import { test, expect } from "@playwright/test";

test("settings report actual browser storage outcomes", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
  await page.evaluate(() => {
    sessionStorage.setItem("stc_dashboard_session_seen_v1", "true");
    sessionStorage.setItem("stc_dashboard_last_context_v1", "synthetic");
    sessionStorage.setItem("synthetic-unrelated", "keep");
    localStorage.setItem("stc_dashboard_session_seen_v1", "local-sentinel");
  });
  const reset = page.getByRole("button", { name: "Reset dashboard context" });
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "This tab" }).getByRole("status")).toContainText("Dashboard context reset");
  expect(await page.evaluate(() => [
    sessionStorage.getItem("stc_dashboard_session_seen_v1"),
    sessionStorage.getItem("stc_dashboard_last_context_v1"),
    sessionStorage.getItem("synthetic-unrelated"),
    localStorage.getItem("stc_dashboard_session_seen_v1"),
  ])).toEqual([null, null, "keep", "local-sentinel"]);
  await expect(reset).toBeFocused();
  await page.getByRole("radio", { name: /Compact/ }).check();
  await expect(page.getByRole("region", { name: "Dashboard display" }).getByRole("status")).toContainText("saved in this browser");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === "stc_table_density_v1_dashboard-surfaces") throw new DOMException("Synthetic denial", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.getByRole("radio", { name: /Standard/ }).click();
  await expect(page.getByRole("region", { name: "Dashboard display" }).getByRole("status")).toContainText("Not saved");
  await expect(page.getByRole("radio", { name: /Compact/ })).toBeChecked();
});

test("settings controls remain readable at mobile and desktop widths", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Browser preferences" })).toBeVisible();
    await page.evaluate(() => {
      localStorage.setItem("stc_table_density_v1_dashboard-surfaces", "standard");
      const set = Storage.prototype.setItem;
      const remove = Storage.prototype.removeItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === "stc_table_density_v1_dashboard-surfaces") throw new DOMException("Synthetic denial", "QuotaExceededError");
        return set.call(this, key, value);
      };
      Storage.prototype.removeItem = function(key) {
        if (key === "stc_dashboard_last_context_v1") throw new DOMException("Synthetic denial", "SecurityError");
        return remove.call(this, key);
      };
    });
    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.getByRole("radio", { name: /Compact/ }).click();
      await expect(page.getByRole("region", { name: "Dashboard display" }).getByRole("status")).toContainText("Not saved");
      await page.evaluate(() => {
        sessionStorage.setItem("stc_dashboard_session_seen_v1", "true");
        sessionStorage.setItem("stc_dashboard_last_context_v1", "synthetic");
      });
      await page.getByRole("button", { name: "Reset dashboard context" }).click();
      await expect(page.getByRole("region", { name: "This tab" }).getByRole("status")).toContainText("could not be fully confirmed");
      for (const name of ["Dashboard display", "This tab", "Other preferences"]) {
        const section = page.getByRole("region", { name });
        await expect.poll(() => section.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await expect(page.getByRole("button", { name: "Reset dashboard context" })).toBeVisible();
    }
  }
});


test("sound mixer contains keyboard focus and returns it on close at narrow and desktop widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto("/settings");
    const opener = page.getByRole("button", { name: "Open Sound Mixer" });
    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await opener.focus();
      await opener.press("Enter");
      const modal = page.getByRole("dialog", { name: "Sound mixer" });
      const close = modal.getByRole("button", { name: "Close sound mixer" });
      await expect(modal).toHaveCount(1);
      await expect(modal).toBeVisible();
      await expect(modal).toHaveAttribute("aria-modal", "true");
      await expect(modal).toContainText("Sound playback is not connected.");
      await expect(close).toBeFocused();
      expect(await modal.evaluate(element => {
        const r = element.getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1 &&
          r.top >= -1 && r.bottom <= innerHeight + 1 &&
          element.scrollWidth <= element.clientWidth + 1;
      })).toBe(true);
      expect(await close.evaluate(element => {
        const r = element.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44;
      })).toBe(true);
      const last = modal.getByRole("button", { name: "Silent" });
      await close.press("Shift+Tab");
      await expect(last).toBeFocused();
      await last.press("Tab");
      await expect(close).toBeFocused();
      await modal.getByRole("button", { name: "Synthwave" }).click();
      await expect(modal.getByRole("button", { name: "Synthwave" })).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Escape");
      await expect(modal).not.toBeVisible();
      await expect(opener).toBeFocused();

      await opener.press("Enter");
      await expect(modal).toBeVisible();
      await expect(modal.getByRole("button", { name: "Synthwave" })).toHaveAttribute("aria-pressed", "true");
      await close.click();
      await expect(modal).not.toBeVisible();
      await expect(opener).toBeFocused();
    }
  }
});
