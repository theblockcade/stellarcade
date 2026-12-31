import { test, expect } from "@playwright/test";

test("explains the distinct data paths without claiming anonymity", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.goto("/privacy");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  await expect(main.getByRole("heading", { name: "Privacy & Data Architecture" })).toBeVisible();
  await expect(main.getByRole("heading", { name: /Guest play/ })).toBeVisible();
  await expect(main.getByRole("link", { name: "Signal Run", exact: true })).toHaveAttribute("href", "/play/signal-run");
  await expect(main).toContainText("does not mean anonymous browsing");
  await expect(main.getByRole("heading", { name: /Wallet-backed profiles/ })).toBeVisible();
  await expect(main).toContainText("public wallet address and profile timestamps");
  await expect(main).toContainText("age-confirmation timestamp");
  await expect(main).toContainText("only to the authenticated owner");
  await expect(main).toContainText("Local data may persist between visits");
  await expect(main.getByRole("link", { name: "Settings", exact: true })).toHaveAttribute("href", "/settings");
  await expect(main).toContainText("tab only");
  await expect(main).toContainText("not backend records or public ledger entries");
  await expect(main).toContainText("does not establish a complete privacy notice");
  await expect(main.getByRole("link", { name: "verifier", exact: true })).toHaveAttribute("href", "/verify");
  await expect(main.getByText(/zero personal data|zero tracking/i)).toHaveCount(0);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(main.getByRole("heading", { name: /Public ledger records/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
