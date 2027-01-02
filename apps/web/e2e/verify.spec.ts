import { test, expect } from "@playwright/test";

test.describe("Fairness Verifier (/verify)", () => {
  test("loads fairness verifier and runs sample vector verification", async ({ page }) => {
    await page.goto("/verify");

    await expect(page.locator("h1").first()).toContainText("Provable Fairness Verifier");

    // Click sample vector 1
    const vectorBtn = page.getByTestId("preset-coin-flip-pass").or(page.getByRole("button", { name: /Coin Flip/i }));
    await expect(vectorBtn.first()).toBeVisible();
    await vectorBtn.first().click();

    // Verify verification button
    const verifyBtn = page.getByTestId("verify-execute-btn");
    await verifyBtn.click();

    // Check verified status
    await expect(page.getByText(/Commitment Verified/i)).toBeVisible();
  });
});


test("manual verifier keeps invalid numeric inputs editable with field-specific errors", async ({ page, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const origin = new URL(baseURL!).origin;
  const blocked: string[] = [];
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.pathname.startsWith("/api/") && route.request().method() === "GET") return route.continue();
    blocked.push(url.href);
    return route.abort();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto("/verify");
    await page.getByTestId("preset-coin-flip-pass").click();
    const request = page.getByTestId("input-request-id");
    const claim = page.getByTestId("input-claimed-result");
    const status = page.getByTestId("verification-status-banner");
    const outcome = page.getByTestId("outcome-value-text");
    await expect(status).toContainText("Commitment Verified");
    await request.fill("");
    await expect(request).toHaveAttribute("aria-invalid", "true");
    await expect(request).toHaveAccessibleDescription(/Request ID must be an unsigned 64-bit integer/);
    await expect(request).toBeFocused();
    await expect(status).toContainText("VERIFICATION FAILED");
    await expect(outcome).toHaveText("—");
    await request.fill("0");
    await expect(request).toHaveAttribute("aria-invalid", "false");
    await request.fill("42");
    await claim.fill("abc");
    await expect(claim).toHaveAttribute("aria-invalid", "true");
    await expect(claim).toHaveAccessibleDescription(/Claimed result must be an unsigned 64-bit integer/);
    await expect(claim).toBeFocused();
    await expect(claim).toHaveValue("abc");
    await expect(status).toContainText("VERIFICATION FAILED");
    await expect(outcome).toHaveText("—");
    const errorText = page.locator("#claimed-result-input-error");
    const initial = await claim.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    for (const textSize of [100, 200]) {
      const largeText = textSize === 200 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
      await expect.poll(() => claim.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBe(initial * textSize / 100);
      await expect.poll(() => claim.evaluate(el => {
        const error = document.getElementById("claimed-result-input-error")!;
        return [el, error].every(node => {
          const b = node.getBoundingClientRect();
          return b.left >= -1 && b.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1;
        });
      })).toBe(true);
      await expect(errorText).toBeVisible();
      await claim.scrollIntoViewIfNeeded();
      await page.screenshot({ path: testInfo.outputPath(`invalid-claim-${width}-${textSize}.png`), animations: "disabled" });
      if (largeText) await largeText.evaluate(el => el.remove());
    }
    await claim.fill("0");
    await expect(claim).toHaveAttribute("aria-invalid", "false");
    await expect(status).toContainText("VERIFICATION FAILED");
    await expect(page.getByText("Matches claimed result", { exact: true })).toBeVisible();
    await claim.fill("");
    await expect(claim).toHaveAttribute("aria-invalid", "false");
    await expect(status).toContainText("Commitment Verified");
    await expect(page.getByText("Matches claimed result", { exact: true })).toHaveCount(0);
  }
  expect(blocked).toEqual([]);
});
