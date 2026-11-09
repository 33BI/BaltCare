import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

async function openFilters(page: Page): Promise<void> {
  const toggle = page.locator('label[for="filters-toggle"]');
  if (await toggle.isVisible()) {
    await toggle.click();
  }
}

test.describe("home page", () => {
  test("shows the discovery sections with real data", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("heading", { name: "Browse by specialty" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Doctors on BaltCare" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "How BaltCare works" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Why choose BaltCare" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Run a clinic?" })).toBeVisible();
    await expect(page.getByText("Demo profile").first()).toBeVisible();
  });

  test("searches from the hero form", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("searchbox", { name: /Search doctors, clinics/ }).fill("bērziņa");
    await page.getByRole("button", { name: "Find a doctor" }).first().click();
    await expect(page).toHaveURL(/\/en\/doctors\?q=/);
    await expect(page.getByRole("heading", { name: "Dr. Ilze Bērziņa" })).toBeVisible();
  });

  test("country shortcut opens filtered results", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "Estonia" }).first().click();
    await expect(page).toHaveURL(/country=EE/);
    await expect(page.getByText("10 doctors found")).toBeVisible();
  });

  test("For clinics scrolls to the clinic section", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "For clinics" }).click();
    await expect(page).toHaveURL(/#clinics$/);
    await expect(page.getByText("Clinic onboarding is not open yet.")).toBeInViewport();
  });
});

test.describe("doctor search", () => {
  test("lists all seeded doctors and paginates", async ({ page }) => {
    await page.goto("/en/doctors");
    await expect(page.getByText("30 doctors found")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(10);
    await page.getByRole("link", { name: "Next" }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByRole("article")).toHaveCount(10);
    await expect(page.getByText("Page 2 of 3")).toBeVisible();
  });

  test("keeps filters in the URL and restores them from it", async ({ page }) => {
    await page.goto("/en/doctors?country=LT&specialty=dermatologist&type=video");
    await expect(page.getByText("1 doctor found")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dr. Rūta Kazlauskaitė" })).toBeVisible();
    await expect(page.getByLabel("Country")).toHaveValue("LT");
    await expect(page.getByLabel("Specialty", { exact: true })).toHaveValue("dermatologist");
    await expect(page.getByLabel("Consultation type")).toHaveValue("video");
  });

  test("applies filters interactively and clears them", async ({ page }) => {
    await page.goto("/en/doctors");
    await openFilters(page);
    await page.getByLabel("Country").selectOption("LV");
    await expect(page).toHaveURL(/country=LV/);
    await expect(page.getByText("10 doctors found")).toBeVisible();
    await page.getByLabel("Spoken language").selectOption("ru");
    await expect(page.getByText("5 doctors found")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).toHaveURL(/\/en\/doctors$/);
    await expect(page.getByText("30 doctors found")).toBeVisible();
  });

  test("debounces typing into the search box", async ({ page }) => {
    await page.goto("/en/doctors", { waitUntil: "networkidle" });
    await openFilters(page);
    await page.getByLabel("Doctor, clinic, specialty or city").pressSequentially("kask");
    await expect(page).toHaveURL(/q=kask/);
    await expect(page.getByText("1 doctor found")).toBeVisible();
  });

  test("filters by price range and sorts by price", async ({ page }) => {
    await page.goto("/en/doctors?maxPrice=40&sort=price_asc");
    await expect(page.getByText("5 doctors found")).toBeVisible();
    const prices = await page.getByText(/^from €/).allTextContents();
    expect(prices[0]).toBe("from €30");
  });

  test("shows an accurate empty state when nothing matches", async ({ page }) => {
    await page.goto("/en/doctors?verified=1");
    await expect(page.getByText("0 doctors found")).toBeVisible();
    await expect(page.getByRole("heading", { name: "No doctors match your search" })).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page.getByText("30 doctors found")).toBeVisible();
  });

  test("ignores invalid parameters and out-of-range pages", async ({ page }) => {
    await page.goto("/en/doctors?country=XX&sort=oops&maxPrice=abc");
    await expect(page.getByText("30 doctors found")).toBeVisible();
    await page.goto("/en/doctors?page=99");
    await expect(page).toHaveURL(/\/en\/doctors/);
    await expect(page.getByText("30 doctors found")).toBeVisible();
  });

  test("treats wildcard characters literally", async ({ page }) => {
    await page.goto("/en/doctors?q=%25");
    await expect(page.getByText("0 doctors found")).toBeVisible();
  });
});

test.describe("profiles", () => {
  test("navigates from results to a doctor profile and its clinic", async ({ page }) => {
    await page.goto("/en/doctors?q=liepins");
    await page.getByRole("link", { name: "View profile" }).click();
    await expect(page).toHaveURL(/\/en\/doctors\/janis-liepins$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dr. Jānis Liepiņš");
    await expect(page.getByText("No verified reviews yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Appointments" })).toBeVisible();
    await expect(page.getByText("Available times")).toBeVisible();
    await expect(page.getByText("€85").first()).toBeVisible();
    await page.getByRole("heading", { name: "Demo Clinic Liepāja" }).getByRole("link").click();
    await expect(page).toHaveURL(/\/en\/clinics\/demo-clinic-liepaja$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Demo Clinic Liepāja");
    await expect(page.getByRole("link", { name: "Open in OpenStreetMap" })).toHaveAttribute(
      "href",
      /openstreetmap\.org/,
    );
  });

  test("returns 404 for unknown doctors and clinics", async ({ page }) => {
    expect((await page.goto("/en/doctors/nobody"))?.status()).toBe(404);
    expect((await page.goto("/en/clinics/nowhere"))?.status()).toBe(404);
  });

  test("marks demo profiles as not indexable", async ({ page }) => {
    await page.goto("/en/doctors/anna-ozola");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("localizes prices and biography", async ({ page }) => {
    await page.goto("/lv/doctors/ilze-berzina");
    await expect(page.getByText("Demonstrācijas profils ar izdomātu informāciju.")).toBeVisible();
    await expect(page.getByText(/70\s?€/)).toBeVisible();
  });
});

test.describe("specialties", () => {
  test("opens a specialty search from the directory", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "Specialties" }).first().click();
    await expect(page).toHaveURL(/\/en\/specialties$/);
    await expect(page.getByRole("link")).toContainText(["Dermatologist"]);
    await page.getByRole("link", { name: "Dermatologist" }).click();
    await expect(page).toHaveURL(/specialty=dermatologist/);
    await expect(page.getByText("3 doctors found")).toBeVisible();
  });

  test("shows localized specialty names", async ({ page }) => {
    await page.goto("/et/specialties");
    await expect(page.getByRole("link", { name: "Hambaarst" })).toBeVisible();
  });
});

test.describe("language switching", () => {
  test("keeps the current page and filters", async ({ page }) => {
    await page.goto("/en/doctors?country=EE");
    await page.getByRole("link", { name: "Switch language to Eesti" }).click();
    await expect(page).toHaveURL(/\/et\/doctors\?country=EE$/);
    await expect(page.getByText("Leitud 10 arsti")).toBeVisible();
  });
});

for (const path of [
  "/en",
  "/lv/doctors",
  "/en/doctors?country=LT",
  "/lt/doctors/ruta-kazlauskaite",
  "/et/clinics/demo-clinic-tallinn",
  "/en/specialties",
  "/en/doctors?verified=1",
]) {
  test(`has no accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expectNoAccessibilityViolations(page);
  });

  test(`does not overflow horizontally on ${path}`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("serves a sitemap and robots file", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("/lv/doctors");
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap:");
});
