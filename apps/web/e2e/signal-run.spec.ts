import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { dailyBoards, shortestSolution } from "../app/play/signal-run/engine";

// The Render API and Stellar RPC are unavailable, not every network request.
// Guest gameplay may only use local static assets; no contract/wallet calls.
const blockedOrigin = (url: URL) =>
  url.origin === "https://stellarcade-backend.onrender.com" ||
  url.origin === "https://stellarcade-arbiter.onrender.com" ||
  url.origin === "https://soroban-testnet.stellar.org" ||
  url.origin === "https://horizon-testnet.stellar.org" ||
  url.origin === "https://horizon.stellar.org";

async function openGuest(page: Page, touch = false) {
  await page.route(url => blockedOrigin(url), route => route.abort());
  await page.goto("/games");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  await expect(main.getByRole("heading", { name: "Games Arena" })).toBeVisible();
  await expect(main.getByTestId("catalog-entry-status")).toHaveText(["Availability unverified", "Availability unverified", "Availability unverified"]);
  await expect(main.getByRole("group", { name: "Filter games by category" })).toHaveCount(0);
  const entry = main.getByRole("link", { name: "Play Signal Run" });
  await expect(entry).toBeVisible();
  const requests: string[] = [];
  page.on("request", request => { if (blockedOrigin(new URL(request.url()))) requests.push(request.url()); });
  if (touch) await entry.tap(); else await entry.click();
  await expect(page).toHaveURL(/\/play\/signal-run$/);
  await expect(page.getByRole("group", { name: "5 by 5 route board" })).toBeVisible();
  await expect(page.getByRole("button", { name: /connect wallet/i })).toHaveCount(0);
  await expect(page.getByText(/No account, wallet, money, tokens, prizes or leaderboard/)).toBeVisible();
  return requests;
}
async function assertBrandTheme(page: Page) {
  // Compare the actual rendered route with shared product tokens, not a screenshot snapshot.
  const styles = await page.evaluate(() => {
    const probe = document.createElement("span");
    document.body.appendChild(probe);
    const token = (name: string) => {
      probe.style.color = "var(" + name + ")";
      return getComputedStyle(probe).color;
    };
    const css = (selector: string) => getComputedStyle(document.querySelector(selector)!);
    const result = {
      root: css(".signal-run").backgroundColor,
      headline: css(".signal-run h1 span").color,
      primary: css(".signal-run .primary").backgroundColor,
      player: css(".signal-run .tile.player").backgroundColor,
      relay: css(".signal-run .tile.relay.next .glyph").backgroundColor,
      panel: css(".signal-run .intro").backgroundColor,
      display: css(".signal-run h1").fontFamily,
      body: css(".signal-run").fontFamily,
      navy: token("--sc-bg-dark"),
      teal: token("--sc-accent"),
      card: token("--sc-bg-card"),
      commonBody: getComputedStyle(document.body).fontFamily,
      displayDeclaration: getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim(),
      displayToken: (probe.style.fontFamily = "var(--font-display)", getComputedStyle(probe).fontFamily),
    };
    probe.remove();
    return result;
  });
  expect(styles.root).toBe(styles.navy);
  expect(styles.headline).toBe(styles.teal);
  expect(styles.primary).toBe(styles.teal);
  expect(styles.player).toBe(styles.teal);
  expect(styles.relay).toBe(styles.teal);
  expect(styles.panel).toBe(styles.card);
  expect(styles.body).toBe(styles.commonBody);
  expect(styles.displayDeclaration).not.toBe("");
  expect(styles.display).not.toBe(styles.body);
  expect(styles.display).toBe(styles.displayToken);
  await expect(page.locator(".signal-run .brand-mark")).toBeVisible();
  await expect.poll(() => page.locator(".signal-run .brand-mark").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  // Focus remains identifiable on the bright teal player via dark inset ring.
  await page.getByRole("button", { name: "Untimed practice" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".tile.player")).toBeFocused();
  await expect(page.locator(".tile.player")).toHaveCSS("outline-color", styles.navy);
  await page.getByRole("button", { name: "End run" }).click();
  await page.getByRole("button", { name: "Choose mode" }).click();
}

function direction(a: number, b: number) { return b === a + 1 ? "ArrowRight" : b === a - 1 ? "ArrowLeft" : b === a + 5 ? "ArrowDown" : "ArrowUp"; }
async function assertWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
  // Check actual controls, not only document overflow (site body clips x overflow).
  await expect.poll(() => page.getByRole("group", { name: "5 by 5 route board" }).locator("button").evaluateAll((tiles) =>
    tiles.length === 25 && tiles.every(tile => {
      const b = tile.getBoundingClientRect();
      return b.width >= 44 && b.height >= 44 && b.left >= -1 && b.right <= innerWidth + 1;
    }))).toBe(true);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}
async function solveAll(page: Page, touch: boolean) {
  const day = await page.locator("#daily-date").innerText();
  const boards = dailyBoards(day);
  const practice = page.getByRole("button", { name: "Untimed practice" });
  if (touch) await practice.tap(); else { await practice.focus(); await page.keyboard.press("Enter"); }
  await expect(page.locator("#time")).toHaveText("Untimed");
  let moves = 0;
  for (let stage = 0; stage < boards.length; stage++) {
    const path = shortestSolution(boards[stage])!;
    await expect(page.locator("#stage-number")).toHaveText("0" + (stage + 1) + " / 03");
    await expect(page.locator(".tile.player")).toHaveAttribute("data-cell", String(path[0]));
    for (let i = 1; i < path.length; i++) {
      if (touch) await page.locator('[data-cell="' + path[i] + '"]').tap();
      else await page.keyboard.press(direction(path[i - 1], path[i]));
      moves++;
      await expect(page.locator("#moves")).toHaveText(String(moves));
    }
  }
  await expect(page.getByRole("heading", { name: "Signal complete" })).toBeVisible();
  await expect(page.locator("#run-time-label")).toHaveText("Elapsed");
  await expect(page.locator("#time")).toHaveText(await page.locator("#summary strong").last().innerText());
  await expect(page.locator("#summary strong").first()).toHaveText("3/3");
  await expect(page.locator("#share-text")).toHaveValue(new RegExp("Signal Run.*" + day + " UTC\nUntimed practice · 3/3 boards"));
  const replay = page.getByRole("button", { name: "Play same boards" });
  if (touch) await replay.tap(); else { await replay.focus(); await page.keyboard.press("Enter"); }
  await expect(page.locator("#moves")).toHaveText("0");
  await expect(page.locator(".tile.player")).toHaveAttribute("data-cell", String(boards[0].start));
}

test("catalog guest entry is independent of Render and RPC; keyboard, replay and narrow layout", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests = await openGuest(page);
  for (const width of [320, 390, 768, 1440]) await assertWidth(page, width);
  await assertBrandTheme(page);
  await expect(page.locator(".tile").first()).toHaveCSS("transition-duration", "0s");
  await solveAll(page, false);
  expect(requests).toEqual([]);
});

test("catalog to full guest route and replay with touch, without wallet or RPC", async ({ browser, browserName, baseURL }) => {
  test.skip(browserName === "firefox", "Touch emulation is checked in Chromium and WebKit.");
  test.setTimeout(90_000);
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    const requests = await openGuest(page, true);
    await assertWidth(page, 320);
    await assertWidth(page, 390);
    await solveAll(page, true);
    expect(requests).toEqual([]);
  } finally { await context.close(); }
});

test("timed expiry, undo and restart preserve move count, keyboard focus leaves the board", async ({ page }) => {
  await page.route(url => blockedOrigin(url), route => route.abort());
  const requests: string[] = [];
  page.on("request", request => { if (blockedOrigin(new URL(request.url()))) requests.push(request.url()); });
  await page.goto("/play/signal-run");
  await expect(page.getByRole("group", { name: "5 by 5 route board" })).toBeVisible();
  await page.clock.install();
  await page.getByRole("button", { name: "Play 90s" }).click();
  const day = await page.locator("#daily-date").innerText();
  const path = shortestSolution(dailyBoards(day)[0])!;
  await page.keyboard.press(direction(path[0], path[1]));
  await expect(page.locator("#moves")).toHaveText("1");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator(".tile.player")).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("#moves")).toHaveText("1");
  await expect(page.locator(".tile.player")).toHaveAttribute("data-cell", String(path[0]));
  await page.keyboard.press(direction(path[0], path[1]));
  await page.getByRole("button", { name: "Restart board" }).click();
  await expect(page.locator("#moves")).toHaveText("2");
  await expect(page.locator(".tile.player")).toHaveAttribute("data-cell", String(path[0]));
  await page.clock.fastForward(91_000);
  await expect(page.getByRole("heading", { name: "Time's up" })).toBeVisible();
  await expect(page.locator("#run-time-label")).toHaveText("Elapsed");
  await expect(page.locator("#time")).toHaveText("1:30");
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Board progress" }).locator('[aria-current="step"]')).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Board progress" }).getByRole("listitem").first()).toContainText("Ended");
  await expect(page.getByRole("list", { name: "Relay progress" }).locator('[aria-current="step"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Play same boards" })).toBeVisible();
  await page.getByRole("button", { name: "Play same boards" }).click();
  await expect(page.locator("#moves")).toHaveText("0");
  await page.getByRole("button", { name: "End run" }).click();
  await expect(page.getByRole("heading", { name: "Run ended" })).toBeVisible();
  expect(requests).toEqual([]);
});

test("UTC midnight keeps an active run and explicit replay, but new-day mode refreshes", async ({ page }) => {
  await page.route(url => blockedOrigin(url), route => route.abort());
  await page.clock.install({ time: new Date("2026-12-29T23:59:30Z") });
  await page.goto("/play/signal-run");
  await expect(page.locator("#daily-date")).toHaveText("2026-12-29");
  await page.getByRole("button", { name: "Play 90s" }).click();
  await page.clock.fastForward(31_000);
  await expect(page.locator("#daily-date")).toHaveText("2026-12-29");
  await expect(page.locator("#mode-area")).toBeHidden();
  await page.getByRole("button", { name: "End run" }).click();
  await page.getByRole("button", { name: "Play same boards" }).click();
  await expect(page.locator("#daily-date")).toHaveText("2026-12-29");
  await page.getByRole("button", { name: "End run" }).click();
  const choose = page.getByRole("button", { name: "Choose mode" });
  await choose.hover();
  await expect(choose).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(choose).toHaveCSS("color", "rgb(255, 255, 255)");
  await choose.click();
  await expect(page.locator("#daily-date")).toHaveText("2026-12-30");
  // Idle page crosses midnight without a reload; it displays the next day.
  await page.clock.setSystemTime(new Date("2026-12-30T23:59:59Z"));
  await page.clock.fastForward(2_000);
  await expect(page.locator("#daily-date")).toHaveText("2026-12-31");
  await page.getByRole("button", { name: "Untimed practice" }).click();
  await expect(page.locator(".tile.player")).toHaveAttribute("data-cell", String(dailyBoards("2026-12-31")[0].start));
});

test("guest mast and headline reflow with enlarged text; skip target receives keyboard focus", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests = await openGuest(page);
  const heading = page.getByRole("heading", { name: "Signal Run", exact: true });
  const play = page.getByRole("button", { name: "Play 90s" });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.reload();
    await expect(page.getByRole("group", { name: "5 by 5 route board" })).toBeVisible();
    await expect(heading).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const baseSize = await heading.evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize));
    for (const textSize of [100, 200]) {
      if (textSize === 200) await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect.poll(() => page.evaluate(() => {
        const root = document.querySelector(".signal-run")!;
        const headline = root.querySelector("h1")!;
        const hero = root.querySelector(".hero")!;
        const mast = root.querySelector(".mast")!;
        const brand = root.querySelector(".brand")!;
        const local = root.querySelector(".local")!;
        const date = root.querySelector(".date-chip")!;
        const fits = (el: Element) => {
          const bounds = el.getBoundingClientRect();
          return bounds.left >= -1 && bounds.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
        };
        const textFits = (el: Element) => {
          const bounds = el.getBoundingClientRect();
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(node);
            if ([...range.getClientRects()].some(rect => rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) return false;
          }
          return true;
        };
        return [headline, hero, mast, brand, local, date].every(fits)
          && textFits(headline) && textFits(brand)
          && brand.getBoundingClientRect().right <= local.getBoundingClientRect().left + 1
          && document.documentElement.scrollWidth <= innerWidth + 1;
      })).toBe(true);
      if (textSize === 200 && width <= 390) {
        const size = await heading.evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize));
        // Confirm we actually enlarged the title instead of shrinking it to fit.
        expect(size).toBeGreaterThanOrEqual(baseSize * 1.99);
      }
      await expect(play).toBeVisible();
      await assertWidth(page, width);
      const skip = page.getByRole("link", { name: "Skip to game" });
      await skip.focus();
      await expect(skip).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(play).toBeFocused();
    }
  }
  expect(requests).toEqual([]);
});


test("rejected pointer and keyboard moves retain current-position focus and disabled states", async ({ page }) => {
  await openGuest(page);
  const board = page.getByRole("group", { name: "5 by 5 route board" });
  for (const width of [320, 390, 768, 1440]) {
    await assertWidth(page, width);
    await page.getByRole("button", { name: "Untimed practice" }).click();
    const player = board.locator(".tile.player");
    const valid = board.locator(".tile.adjacent").first();
    const initial = Number(await player.getAttribute("data-cell"));
    const distant = await board.locator(".tile:not(.wall):not(.player)").evaluateAll((tiles, position) => tiles.map(tile => Number(tile.getAttribute("data-cell"))).find(cell => Math.abs(Math.floor(position / 5) - Math.floor(cell / 5)) + Math.abs(position % 5 - cell % 5) > 1), initial);
    expect(distant).toBeDefined();
    const invalid = board.locator(`[data-cell="${distant}"]`);
    const target = Number(await valid.getAttribute("data-cell"));
    await expect(player).toBeFocused();
    await expect(valid).toHaveAttribute("aria-disabled", "false");
    await expect(invalid).toHaveAttribute("aria-disabled", "true");
    await expect(board.locator(".tile.wall").first()).toHaveAttribute("aria-disabled", "true");
    // Real pointer input on a perceivable, unavailable cell should still explain the rejection.
    // Playwright's normal click waits for aria-enabled, so use the actual pointer coordinates.
    await invalid.scrollIntoViewIfNeeded();
    const bounds = (await invalid.boundingBox())!;
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await expect(player).toBeFocused();
    await expect(player).toHaveAttribute("data-cell", String(initial));
    await expect(page.locator("#moves")).toHaveText("0");
    await expect(page.locator("#signal-status")).toContainText("Move one square at a time.");
    await page.keyboard.press(direction(initial, target));
    await expect(player).toHaveAttribute("data-cell", String(target));
    await expect(player).toBeFocused();
    await expect(page.locator("#moves")).toHaveText("1");
    await page.keyboard.press(direction(target, initial));
    await expect(player).toHaveAttribute("data-cell", String(target));
    await expect(player).toBeFocused();
    await expect(page.locator("#moves")).toHaveText("1");
    await expect(page.locator("#signal-status")).toContainText("Your trail is closed.");
    await expect(board.locator(`[data-cell="${initial}"]`)).toHaveAttribute("aria-disabled", "true");
    await page.getByRole("button", { name: "End run" }).click();
    await page.getByRole("button", { name: "Choose mode" }).click();
  }
});


type DeferredClipboardWindow = Window & {
  __signalCopyWrites: { text: string; resolve(): void; reject(): void }[];
};

test("guest result copies serialize and late feedback cannot claim or select a different result", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    const mock = window as unknown as DeferredClipboardWindow;
    mock.__signalCopyWrites = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: (text: string) => new Promise<void>((resolve, reject) => {
        mock.__signalCopyWrites.push({ text, resolve, reject: () => reject(new DOMException("Denied", "NotAllowedError")) });
      }),
    } });
  });
  const requests = await openGuest(page);
  const copy = page.getByRole("button", { name: "Copy result text" });
  const status = page.locator("#copy-status");
  const result = page.locator("#result");
  const text = page.locator("#share-text");
  const writes = () => page.evaluate(() => (window as unknown as DeferredClipboardWindow).__signalCopyWrites.map(write => write.text));
  const settle = (index: number, success: boolean) => page.evaluate(({ index, success }) => {
    const write = (window as unknown as DeferredClipboardWindow).__signalCopyWrites[index];
    if (success) write.resolve(); else write.reject();
  }, { index, success });
  for (const width of [320, 390, 1440]) {
    await assertWidth(page, width);
    await page.getByRole("button", { name: "Untimed practice" }).click();
    await page.getByRole("button", { name: "End run" }).click();
    const before = (await writes()).length;
    const first = await text.inputValue();
    await expect.poll(() => text.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await copy.click();
    await expect(status).toHaveText("Copying this result…");
    await expect(copy).toBeDisabled();
    // ARIA-disabled still receives raw keyboard input; the ref guard must
    // prevent a second write regardless of the rendered button state.
    await copy.focus();
    await page.keyboard.press("Enter");
    expect(await writes()).toEqual(expect.arrayContaining([first]));
    expect((await writes()).length).toBe(before + 1);
    await result.scrollIntoViewIfNeeded();
    await result.screenshot({ path: testInfo.outputPath(`copy-pending-${width}.png`) });
    await page.getByRole("button", { name: "Play same boards" }).click();
    await page.locator(".tile.adjacent").first().click();
    await page.getByRole("button", { name: "End run" }).click();
    const second = await text.inputValue();
    expect(second).not.toBe(first);
    await expect(copy).toBeDisabled();
    await expect(status).toContainText("Previous result copy is finishing");
    await expect(result).toBeFocused();
    await settle(before, true);
    await expect(copy).toBeEnabled();
    await expect(status).toBeEmpty();
    await expect(result).toBeFocused();
    await copy.click();
    expect((await writes()).at(-1)).toBe(second);
    // A mode change while copying also invalidates its rejection fallback.
    await page.getByRole("button", { name: "Choose mode" }).click();
    await page.getByRole("button", { name: "Untimed practice" }).click();
    await page.getByRole("button", { name: "End run" }).click();
    await expect(status).toContainText("Previous result copy is finishing");
    await settle(before + 1, false);
    await expect(copy).toBeEnabled();
    await expect(status).toBeEmpty();
    await expect(result).toBeFocused();
    await copy.click();
    expect((await writes()).at(-1)).toBe(await text.inputValue());
    await settle(before + 2, true);
    await expect(status).toHaveText("Result copied.");
    await copy.click();
    await settle(before + 3, false);
    await expect(status).toContainText("Use your device's Copy command.");
    await expect(text).toBeFocused();
    expect(await text.evaluate((el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
    expect((await writes()).length).toBe(before + 4);
    await expect.poll(async () => copy.evaluate(el => el.getBoundingClientRect().height >= 44 && el.getBoundingClientRect().right <= innerWidth + 1)).toBe(true);
    await result.screenshot({ path: testInfo.outputPath(`copy-manual-${width}.png`) });
    await page.getByRole("button", { name: "Choose mode" }).click();
  }
  expect(requests).toEqual([]);
});

test("guest manual share preview fits the current result at phone, tablet and desktop widths", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: () => Promise.reject(new DOMException("Denied", "NotAllowedError")),
    } });
  });
  const requests = await openGuest(page);
  await page.getByRole("button", { name: "Untimed practice" }).click();
  await page.getByRole("button", { name: "End run" }).click();
  const text = page.locator("#share-text");
  const copy = page.getByRole("button", { name: "Copy result text" });
  const result = page.locator("#result");
  const initial = await text.inputValue();
  for (const width of [320, 390, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => text.evaluate(el => el.scrollHeight <= el.clientHeight + 1), { message: `Full manual result should be visible at ${width}px` }).toBe(true);
    if (width === 1440) expect(await text.evaluate(el => el.getBoundingClientRect().height)).toBeLessThanOrEqual(80);
    await expect(text).toHaveCSS("resize", "vertical");
    expect(await text.inputValue()).toBe(initial);
    await copy.click();
    await expect(page.locator("#copy-status")).toContainText("Use your device's Copy command.");
    await expect(text).toBeFocused();
    expect(await text.evaluate((el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true);
    await result.screenshot({ path: testInfo.outputPath(`share-preview-${width}.png`) });
  }
  expect(requests).toEqual([]);
});

test("guest relay and board progress expose current steps and recover after undo, restart and end", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests = await openGuest(page);
  const relays = page.getByRole("list", { name: "Relay progress" });
  const stages = page.getByRole("list", { name: "Board progress" });
  const relayItems = relays.getByRole("listitem");
  const stageItems = stages.getByRole("listitem");
  const currentRelay = relays.locator('[aria-current="step"]');
  const currentBoard = stages.locator('[aria-current="step"]');
  const day = await page.locator("#daily-date").innerText();
  const boards = dailyBoards(day);
  const path = shortestSolution(boards[0])!;
  const firstRelayIndex = path.indexOf(boards[0].relays[0]);
  const lastRelayIndex = path.indexOf(boards[0].relays.at(-1)!);
  expect(firstRelayIndex).toBeGreaterThan(0);
  expect(lastRelayIndex).toBeGreaterThan(firstRelayIndex);
  await expect(relayItems).toHaveCount(boards[0].relays.length);
  await expect(stageItems).toHaveCount(3);
  await expect(relayItems.first()).toContainText("First");
  await expect(relayItems.nth(1)).toContainText("Pending");
  await expect(stageItems.first()).toContainText("Ready");
  await expect(stageItems.nth(1)).toContainText("Upcoming");
  await expect(currentRelay).toHaveCount(0);
  await expect(currentBoard).toHaveCount(0);

  await page.getByRole("button", { name: "Untimed practice" }).click();
  await expect(currentRelay).toHaveCount(1);
  await expect(currentRelay).toContainText("Next");
  await expect(currentBoard).toHaveCount(1);
  await expect(currentBoard).toContainText("First lightCurrent");
  const accessibleRelays = await relays.ariaSnapshot();
  expect(accessibleRelays).toContain("Relay progress");
  expect(accessibleRelays).toContain("Next");
  expect(accessibleRelays).toContain("Pending");
  const accessibleStages = await stages.ariaSnapshot();
  expect(accessibleStages).toContain("Board progress");
  expect(accessibleStages).toContain("Current");

  for (let i = 1; i <= firstRelayIndex; i++) await page.keyboard.press(direction(path[i - 1], path[i]));
  await expect(relayItems.first()).toContainText("Lit");
  await expect(relayItems.nth(1)).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(relayItems.first()).toHaveAttribute("aria-current", "step");
  await expect(relayItems.first()).toContainText("Next");
  await page.keyboard.press(direction(path[firstRelayIndex - 1], path[firstRelayIndex]));
  await page.getByRole("button", { name: "Restart board" }).click();
  await expect(relayItems.first()).toHaveAttribute("aria-current", "step");

  for (let i = 1; i <= lastRelayIndex; i++) await page.keyboard.press(direction(path[i - 1], path[i]));
  await expect(currentRelay).toHaveCount(0);
  await expect(relayItems.filter({ hasText: "Lit" })).toHaveCount(boards[0].relays.length);
  await expect(page.locator("#exit-status")).toHaveText("EXIT OPEN");
  for (let i = lastRelayIndex + 1; i < path.length; i++) await page.keyboard.press(direction(path[i - 1], path[i]));
  await expect(stageItems.first()).toContainText("Done");
  await expect(stageItems.nth(1)).toHaveAttribute("aria-current", "step");
  await expect(stageItems.nth(1)).toContainText("Current");
  await expect(relayItems).toHaveCount(boards[1].relays.length);
  await expect(currentRelay).toHaveCount(1);

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const zoom of [100, 200]) {
      const size = zoom === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await expect.poll(() => page.evaluate(() => {
        const elements = [...document.querySelectorAll(".relay-row, #relay-list, .relay-pill, .stage-progress, .stage-item, .stage-info, .stage-par")];
        return elements.every(el => {
          const bounds = el.getBoundingClientRect();
          return bounds.left >= -1 && bounds.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
        });
      })).toBe(true);
      await relays.screenshot({ path: testInfo.outputPath(`relay-progress-${width}-${zoom}.png`) });
      await stages.screenshot({ path: testInfo.outputPath(`board-progress-${width}-${zoom}.png`) });
      if (size) await size.evaluate(el => el.remove());
    }
  }

  await page.getByRole("button", { name: "End run" }).click();
  await expect(currentBoard).toHaveCount(0);
  await expect(currentRelay).toHaveCount(0);
  await expect(stageItems.nth(1)).toContainText("Ended");
  await expect(relayItems.filter({ hasText: "Unlit" })).toHaveCount(boards[1].relays.length);
  await page.getByRole("button", { name: "Play same boards" }).click();
  await expect(stageItems.first()).toHaveAttribute("aria-current", "step");
  await expect(stageItems.first()).toContainText("Current");
  await expect(relayItems.first()).toContainText("Next");
  await page.getByRole("button", { name: "End run" }).click();
  await page.getByRole("button", { name: "Choose mode" }).click();
  await expect(currentBoard).toHaveCount(0);
  await expect(stageItems.first()).toContainText("Ready");
  expect(requests).toEqual([]);
});

test("guest timing readout distinguishes ready, countdown, untimed and elapsed with responsive labels", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests = await openGuest(page);
  const stats = page.locator(".stats");
  const readout = page.locator("#time");
  const label = page.locator("#run-time-label");
  const timer = page.getByRole("timer", { name: /time left/i });
  await expect(label).toHaveText("Time");
  await expect(readout).toHaveText("Ready");
  await expect(stats).toContainText("Total par");
  await expect(page.getByRole("timer")).toHaveCount(0);
  const day = await page.locator("#daily-date").innerText();
  const totalPar = dailyBoards(day).reduce((sum, board) => sum + board.par, 0);
  await expect(stats.locator(".stat-value").last()).toHaveText(String(totalPar));
  await page.clock.install();
  await page.getByRole("button", { name: "Play 90s" }).focus();
  await page.keyboard.press("Enter");
  await expect(timer).toBeVisible();
  await expect(timer).toHaveAttribute("aria-live", "off");
  await expect(readout).toHaveText("1:30");
  await page.clock.fastForward(15_000);
  await expect(readout).toHaveText("1:15");
  await expect(label).toHaveText("Time left");
  await page.getByRole("button", { name: "End run" }).click();
  await expect(label).toHaveText("Elapsed");
  await expect(readout).toHaveText("0:15");
  await expect(page.locator("#summary")).toContainText("ELAPSED");
  await expect(page.locator("#summary strong").last()).toHaveText("0:15");
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.getByRole("button", { name: "Play same boards" }).click();
  await expect(timer).toBeVisible();
  await expect(readout).toHaveText("1:30");
  await page.clock.fastForward(61_000);
  await expect(readout).toHaveText("0:29");
  await expect(page.locator("#signal-status")).toHaveText("30 seconds remaining.");
  await page.clock.fastForward(20_000);
  await expect(page.locator("#signal-status")).toHaveText("10 seconds remaining.");
  await page.clock.fastForward(10_000);
  await expect(label).toHaveText("Elapsed");
  await expect(readout).toHaveText("1:30");
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.getByRole("button", { name: "Choose mode" }).click();
  await expect(readout).toHaveText("Ready");
  await page.getByRole("button", { name: "Untimed practice" }).click();
  await expect(readout).toHaveText("Untimed");
  await expect(page.getByRole("timer")).toHaveCount(0);
  expect(await stats.ariaSnapshot()).toMatch(/Untimed/);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const zoom of [100, 200]) {
      const size = zoom === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await expect.poll(() => page.locator(".play-top").evaluate(el => {
        const elements = [el, ...el.querySelectorAll(".stage-label, .stats, .stat, .stat-label, .stat-value")];
        return elements.every(child => {
          const b = child.getBoundingClientRect();
          return b.left >= -1 && b.right <= innerWidth + 1 && child.scrollWidth <= child.clientWidth + 1;
        });
      })).toBe(true);
      await page.locator(".play-top").screenshot({ path: testInfo.outputPath(`timing-${width}-${zoom}.png`) });
      if (size) await size.evaluate(el => el.remove());
    }
  }
  await page.clock.fastForward(12_000);
  await page.getByRole("button", { name: "End run" }).click();
  await expect(label).toHaveText("Elapsed");
  await expect(readout).toHaveText(/^\d+:[0-5]\d$/);
  const parts = (await readout.innerText()).split(":").map(Number);
  expect(parts[0] * 60 + parts[1]).toBeGreaterThanOrEqual(12);
  await expect(readout).toHaveText(await page.locator("#summary strong").last().innerText());
  expect(requests).toEqual([]);
});

test("finished guest run prioritizes next actions before secondary content", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests = await openGuest(page);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.getByRole("button", { name: "Untimed practice" }).click();
    await page.getByRole("button", { name: "End run" }).click();
    const result = page.locator("#result");
    const replay = result.getByRole("button", { name: "Play same boards" });
    const choose = result.getByRole("button", { name: "Choose mode" });
    await expect(result).toBeFocused();
    await expect.poll(() => result.evaluate(el =>
      Boolean(el.compareDocumentPosition(document.querySelector(".intro")!) & Node.DOCUMENT_POSITION_FOLLOWING)
      && Boolean(el.querySelector(".result-actions")!.compareDocumentPosition(el.querySelector("#share-text")!) & Node.DOCUMENT_POSITION_FOLLOWING)
      && el.getBoundingClientRect().top >= -1
      && el.querySelector(".result-actions")!.getBoundingClientRect().bottom <= innerHeight + 1
    )).toBe(true);
    await expect(result.getByRole("heading", { name: "Run ended" })).toBeInViewport({ ratio: 1 });
    await expect(replay).toBeInViewport({ ratio: 1 });
    await expect(choose).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
    await expect(replay).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(choose).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(result.getByRole("textbox", { name: "Result to share manually" })).toBeFocused();
    const controls = result.locator("button, textarea");
    const normalSizes = await controls.evaluateAll(elements => elements.map(el => parseFloat(getComputedStyle(el).fontSize)));
    for (const textSize of [100, 200]) {
      const largeText = textSize === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await expect.poll(() => controls.evaluateAll(elements =>
        elements.map(el => parseFloat(getComputedStyle(el).fontSize))
      )).toEqual(normalSizes.map(size => size * textSize / 100));
      await expect.poll(() => result.evaluate(el => {
        const controls = [...el.querySelectorAll("button, textarea")];
        return controls.every(control => {
          const b = control.getBoundingClientRect();
          return b.left >= -1 && b.right <= innerWidth + 1 && b.height >= 44 && control.scrollWidth <= control.clientWidth + 1;
        });
      })).toBe(true);
      await result.screenshot({ path: testInfo.outputPath(`result-${width}-${textSize}.png`), animations: "disabled" });
      if (largeText) await largeText.evaluate(el => el.remove());
    }
    await replay.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".tile.player")).toBeFocused();
    await expect(page.locator("#moves")).toHaveText("0");
    await page.getByRole("button", { name: "End run" }).click();
    await choose.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Play 90s" })).toBeFocused();
  }
  expect(requests).toEqual([]);
});
