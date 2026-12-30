import { expect, test } from "@playwright/test";
import deMessages from "../src/i18n/messages/de.json";
import enMessages from "../src/i18n/messages/en.json";
import esMessages from "../src/i18n/messages/es.json";
import frMessages from "../src/i18n/messages/fr.json";
import jaMessages from "../src/i18n/messages/ja.json";

const cases = [
  { locale: "en-US", messages: enMessages, sections: ["Play", "Compete", "Tools", "Account"], account: "My Account", guest: "Guest Player, View Profile", settings: "Settings" },
  { locale: "de-DE", messages: deMessages, sections: ["Spielen", "Wettbewerb", "Werkzeuge", "Konto"], account: "Mein Konto", guest: "Gastspieler, Profil Anzeigen", settings: "Einstellungen" },
  { locale: "es-ES", messages: esMessages, sections: ["Jugar", "Competir", "Herramientas", "Cuenta"], account: "Mi cuenta", guest: "Jugador Invitado, Ver Perfil", settings: "Configuración" },
  { locale: "fr-FR", messages: frMessages, sections: ["Jouer", "Compétition", "Outils", "Compte"], account: "Mon compte", guest: "Joueur Invité, Voir le Profil", settings: "Paramètres" },
  { locale: "ja-JP", messages: jaMessages, sections: ["プレイ", "競争", "ツール", "アカウント"], account: "マイアカウント", guest: "ゲストプレイヤー, プロフィールを見る", settings: "設定" },
];

const routes = [
  "lobby", "games", "history", "tournaments", "leaderboard", "quests",
  "rewards", "verify", "cleanup", "profile", "settings",
] as const;

for (const entry of cases) {
  test.describe(entry.locale, () => {
    test.use({ locale: entry.locale });

    test("sidebar translations are complete on desktop and mobile without hydration errors", async ({ page }) => {
      const errors: string[] = [];
      const warnings: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => {
        if (message.text().includes("[i18n] Missing translation")) warnings.push(message.text());
      });
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of [768, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/games");
        await expect(page.locator("html")).toHaveAttribute("lang", entry.locale);
        const nav = page.getByRole("navigation", { name: "Primary dashboard" });
        const trigger = page.getByRole("button", { name: "Toggle Sidebar", exact: true });
        // React can temporarily stage SSR markup in a hidden S:0 container.
        // Assert exactly one exposed control and wait for its mobile semantics.
        await expect(trigger).toHaveCount(1);
        // Check the single exposed footer before a mobile modal hides it from the accessibility tree.
        const about = page.getByRole("contentinfo").getByRole("link", { name: entry.messages["footer.about"], exact: true });
        await expect(about).toHaveCount(1);
        await expect(about).toHaveAttribute("href", "/about");
        if (width < 768) {
          await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
          await trigger.click();
        }
        await expect(nav).toBeVisible();
        await expect(nav.locator("[data-sidebar=group-label]")).toHaveText(entry.sections);
        // Explicit dictionary-backed names also catch unknown lookup keys in
        // production, where missing-translation warnings are disabled.
        await expect(nav.getByTestId(/^app-sidebar-link-/)).toHaveCount(routes.length);
        for (const route of routes) {
          await expect(nav.getByTestId(`app-sidebar-link-${route}`)).toHaveAccessibleName(entry.messages[`nav.${route}`]);
        }
        await expect(nav.getByTestId("app-sidebar-link-games")).toHaveAttribute("aria-current", "page");
        await expect.poll(() => nav.locator("[data-sidebar-label], [data-sidebar=group-label]").evaluateAll(
          labels => labels.every(label => label.scrollWidth <= label.clientWidth + 1 && label.scrollHeight <= label.clientHeight + 1)
        )).toBe(true);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
        const profile = nav.getByTestId("sidebar-profile-card");
        await expect(profile).toHaveAccessibleName(entry.guest);
        await profile.click();
        const menu = page.getByRole("menu");
        await expect(menu).toBeVisible();
        await expect(menu.getByText(entry.account, { exact: true })).toBeVisible();
        await expect(menu.getByRole("menuitem")).toHaveCount(3);
        for (const route of ["profile", "portfolio", "settings"] as const) {
          await expect(menu.getByRole("menuitem", { name: entry.messages[`nav.${route}`], exact: true })).toBeVisible();
        }
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
      }
      expect(warnings).toEqual([]);
      expect(errors).toEqual([]);
    });
  });
}

test.describe("unsupported browser locale", () => {
  test.use({ locale: "it-IT" });
  test("defaults to English, then respects saved locale on reload", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/games");
    const headings = page.getByRole("navigation", { name: "Primary dashboard" }).locator("[data-sidebar=group-label]");
    await expect(headings).toHaveText(cases[0].sections);
    await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
    await page.evaluate(() => localStorage.setItem("stellarcade_locale", "fr"));
    await page.reload();
    await expect(headings).toHaveText(cases[3].sections);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr-FR");
    await page.evaluate(() => localStorage.setItem("stellarcade_locale", "not-a-locale"));
    await page.reload();
    await expect(headings).toHaveText(cases[0].sections);
    await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
    expect(errors).toEqual([]);
  });
});
