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
    await expect(main.getByRole("heading", { name: "On-chain games" })).toBeVisible();
    await expect(main.getByRole("group", { name: "Filter games by category" })).toHaveCount(0);
    await expect(page.getByTestId("header-wallet-disconnected")).toHaveCount(0);
    const play = main.getByRole("link", { name: "Play Signal Run" });
    await expect(play).toHaveCount(1);
    await expect(play).toBeInViewport({ ratio: 1 });
    await expect.poll(() => play.evaluate(el => el.getBoundingClientRect().height >= 44)).toBe(true);
    await expect.poll(() => entries.evaluateAll((nodes) => nodes.every((node) => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`games-${width}.png`), fullPage: true, animations: "disabled" });
  }
});

const details = [
  { id: "coinflip-duel", name: "Coinflip Duel", contract: "coin-flip" },
  { id: "rng-dice", name: "Verifiable Dice Roll", contract: "random-generator" },
  { id: "prizepool-gauntlet", name: "Prize Pool Gauntlet", contract: "prize-pool" },
] as const;

test("each on-chain entry opens its own read-only details; legacy deep links work", async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) { external.push(url.origin); return route.abort(); }
    return route.continue();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/games");
  const main = page.getByRole("main");
  const play = main.getByRole("link", { name: "Play Signal Run" });
  await expect(play).toBeInViewport({ ratio: 1 });
  await expect(main.getByRole("link", { name: "Verify Round Proofs" })).toHaveAttribute("href", "/verify");
  await expect(main.getByRole("link", { name: "Lobby Overview" })).toHaveAttribute("href", "/app");
  expect(await play.evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector("#onchain-games-title")!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  for (const { id, name, contract } of details) {
    const trigger = main.getByRole("button", { name: "Details: " + name });
    await expect(trigger).toHaveAttribute("data-testid", "btn-play-game-" + id);
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(contract, { exact: true })).toBeVisible();
    await expect(dialog.getByText("Unverified", { exact: true })).toBeVisible();
    await expect(dialog.getByText(/read-only catalogue entry/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: /connect wallet|bet|wager|play/i })).toHaveCount(0);
    await expect(dialog.locator("[data-testid$='-arena'][data-testid^='btn-confirm']")).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Close details" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
  for (const { id, name, contract } of details) {
    await page.goto("/games?game=" + id);
    const dialog = page.getByRole("dialog", { name });
    await expect(dialog.getByText(contract, { exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /connect wallet|bet|wager|play/i })).toHaveCount(0);
    await dialog.getByRole("button", { name: "Close details" }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/games$/);
  }
  await page.goto("/games?game=unknown-id");
  await expect(main.getByRole("link", { name: "Play Signal Run" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(external.filter(url => /stellar\.org|\.onrender\.com/.test(url))).toEqual([]);
});