import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const headings = {
  en: "Find the right doctor across the Baltics.",
  lv: "Atrodiet piemērotāko ārstu Baltijā.",
  lt: "Raskite tinkamą gydytoją visoje Baltijoje.",
  et: "Leia sobiv arst kogu Baltikumis.",
} as const;

test("root path redirects to the default locale", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
});

for (const [locale, heading] of Object.entries(headings)) {
  test(`renders the ${locale} home page`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  });

  test(`has no detectable accessibility violations in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test("switches language through the header", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "Switch language to Latviešu" }).click();
  await expect(page).toHaveURL(/\/lv$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(headings.lv);
  await expect(page.getByRole("link", { name: "Mainīt valodu uz Latviešu" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("shows a localized not-found page for unknown routes", async ({ page }) => {
  const response = await page.goto("/lt/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Puslapis nerastas");
});

test("does not overflow horizontally", async ({ page }) => {
  await page.goto("/et");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("sends security headers", async ({ request }) => {
  const response = await request.get("/en");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");
});
