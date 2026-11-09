import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("appearance", () => {
  test("follows the device by default and renders without a flash", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "system");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "normal");
  });

  test("lets visitors choose a theme and high contrast and remembers it", async ({ page }) => {
    await page.goto("/en", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Appearance" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("menuitemcheckbox", { name: "High contrast" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
  });

  for (const [name, theme, contrast] of [
    ["dark", "dark", "normal"],
    ["high contrast", "light", "high"],
    ["dark with high contrast", "dark", "high"],
  ] as const) {
    test(`has no accessibility violations in ${name}`, async ({ page, context, baseURL }) => {
      await context.addCookies([
        { name: "theme", value: theme, url: baseURL ?? "http://localhost:3100" },
        { name: "contrast", value: contrast, url: baseURL ?? "http://localhost:3100" },
      ]);
      for (const path of ["/en", "/en/doctors", "/en/contact", "/en/faq"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        await expectNoViolations(page);
      }
    });
  }
});
