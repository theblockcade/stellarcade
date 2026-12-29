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
    // React may stage hidden streamed HTML while the active dashboard mounts.
    // The accessible landmark excludes that dormant copy, while checking the
    // count still fails if the visible route or its live region is duplicated.
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main).toBeVisible();
    await expect(main.getByRole("heading", { name: "Game catalog" })).toBeVisible();
    const status = main.getByRole("status").and(main.getByTestId("catalog-source-status"));
    await expect(status).toHaveCount(1);
    await expect(status).toBeVisible();
    await expect(status).toContainText("Catalog API unavailable");
    await expect(status).toContainText("Availability unverified");
    await expect(status).toHaveAttribute("role", "status");
    await expect(main.getByTestId("catalog-entry-status")).toHaveText(["Unverified", "Unverified", "Unverified"]);
    await expect.poll(() => main.locator("article h3").evaluateAll((nodes) => nodes.every((node) => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    await expect(page.getByText("Games live", { exact: true })).toHaveCount(0);
    await expect.poll(() => status.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`app-${width}.png`), fullPage: true, animations: "disabled" });
    await page.goto("/games");
    await expect(main).toHaveCount(1);
    await expect(main).toBeVisible();
    await expect(main.getByRole("heading", { name: "Games Arena" })).toBeVisible();
    const entries = main.getByTestId("catalog-entry-status");
    await expect(entries).toHaveText(["Availability unverified", "Availability unverified", "Availability unverified"]);
    await expect(page.getByText("Live on Testnet", { exact: true })).toHaveCount(0);
    await expect.poll(() => entries.evaluateAll((nodes) => nodes.every((node) => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`games-${width}.png`), fullPage: true, animations: "disabled" });
  }
});
