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
    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      for (const name of ["Dashboard display", "This tab", "Other preferences"]) {
        const section = page.getByRole("region", { name });
        expect(await section.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await expect(page.getByRole("button", { name: "Reset dashboard context" })).toBeVisible();
    }
  }
});
