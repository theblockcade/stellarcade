import { test, expect } from "@playwright/test";

// Read-only route smoke: no wallet connection, play action or transaction.
// The only catalog request is deliberately failed; local UI assets are allowed.
test("catalog availability stays explicitly unverified when the service is unreachable", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(150_000);
  const localOrigin = new URL(baseURL!).origin;
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== localOrigin) return route.abort();
    if (request.resourceType() === "fetch" && url.pathname === "/games") {
      return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Synthetic catalog outage" }) });
    }
    return route.continue();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "Game catalog" })).toBeVisible();
    await expect(page.getByTestId("catalog-source-status")).toContainText("Catalog API unavailable");
    await expect(page.getByTestId("catalog-source-status")).toContainText("Availability unverified");
    await expect(page.getByTestId("catalog-source-status")).toHaveAttribute("role", "status");
    await expect(page.getByTestId("catalog-entry-status").first()).toHaveText("Unverified");
    await expect.poll(() => page.locator("article h3").evaluateAll((nodes) => nodes.every((node) => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    await expect(page.getByText("Games live", { exact: true })).toHaveCount(0);
    await expect.poll(() => page.getByTestId("catalog-source-status").evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`app-${width}.png`), fullPage: true, animations: "disabled" });
    await page.goto("/games");
    await expect(page.getByRole("heading", { name: "Games Arena" })).toBeVisible();
    await expect(page.getByTestId("catalog-entry-status")).toHaveCount(3);
    await expect(page.getByTestId("catalog-entry-status").first()).toHaveText("Availability unverified");
    await expect(page.getByText("Live on Testnet", { exact: true })).toHaveCount(0);
    await expect.poll(() => page.getByTestId("catalog-entry-status").evaluateAll((nodes) => nodes.every((node) => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`games-${width}.png`), fullPage: true, animations: "disabled" });
  }
});
