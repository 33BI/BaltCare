import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { createVerifiedAccount, e2eEmail, signIn, signOut } from "./helpers";

type DoctorPair = { desktop: string; mobile: string };

const doctors = {
  fullFlow: { desktop: "darius-vaitkus", mobile: "anna-ozola" },
  anonymous: { desktop: "tomas-petrauskas", mobile: "ruta-kazlauskaite" },
  race: { desktop: "marko-saar", mobile: "kadri-tamm" },
  privacy: { desktop: "mindaugas-butkus", mobile: "gintare-jankauskiene" },
  layout: { desktop: "priit-magi", mobile: "liisa-kask" },
} satisfies Record<string, DoctorPair>;

function doctorFor(pair: DoctorPair, testInfo: TestInfo): string {
  return testInfo.project.name === "mobile" ? pair.mobile : pair.desktop;
}

const dateChips = 'main a[href*="date="]';
const timeLinks = 'main a[href*="/book?service="]';

type ChosenSlot = { start: string; service: string; date: string };

async function chooseSlot(page: Page, dayIndex: number, timeIndex: number): Promise<ChosenSlot> {
  await page.locator(dateChips).nth(dayIndex).click();
  await page.waitForURL(/date=/);
  const date = new URL(page.url()).searchParams.get("date");
  await page.locator(timeLinks).nth(timeIndex).click();
  await expect(page).toHaveURL(/\/en\/book\?service=/);
  const params = new URL(page.url()).searchParams;
  const start = params.get("start");
  const service = params.get("service");
  if (!start || !service || !date) {
    throw new Error("The review page is missing booking parameters");
  }
  return { start, service, date };
}

async function confirmBooking(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page).toHaveURL(/\/en\/account\/appointments\/[0-9a-f-]{36}\?notice=booked/);
}

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  // The title streams in after client-side navigation; audit only once it is present.
  await expect(page).toHaveTitle(/.+/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("booking flow", () => {
  test("books, reschedules and cancels an appointment end to end", async ({ page }, testInfo) => {
    const slug = doctorFor(doctors.fullFlow, testInfo);
    await createVerifiedAccount(page, e2eEmail("booking"));

    await page.goto(`/en/doctors/${slug}`);
    await expect(page.getByRole("heading", { name: "Appointments" })).toBeVisible();
    await expect(page.getByText(/Times are shown in clinic time/)).toBeVisible();
    const chosen = await chooseSlot(page, 2, 0);

    await expect(
      page.getByRole("heading", { level: 1, name: "Review your appointment" }),
    ).toBeVisible();
    await expect(
      page.getByText("You can cancel or reschedule free of charge up to 24 hours"),
    ).toBeVisible();
    await confirmBooking(page);
    await expect(page.getByText("Your appointment is confirmed.")).toBeVisible();
    const detail = await page.locator("dl").innerText();
    expect(detail).toContain("Confirmed");

    await page.goto("/en/account/appointments");
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.goto(`/en/doctors/${slug}?service=${chosen.service}&date=${chosen.date}`);
    await expect(page.locator(timeLinks).first()).toBeVisible();
    await expect(page.locator(`a[href*="start=${encodeURIComponent(chosen.start)}"]`)).toHaveCount(
      0,
    );

    await page.goto("/en/account");
    await expect(page.getByRole("heading", { name: "Upcoming appointments" })).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByRole("link", { name: /^Dr\./ }).first().click();
    await expect(page).toHaveURL(/\/en\/account\/appointments\/[0-9a-f-]{36}$/);

    await page.getByRole("link", { name: "Reschedule" }).click();
    await expect(page).toHaveURL(/\/reschedule$/);
    await page.locator(dateChips).nth(3).click();
    await page.waitForURL(/date=/);
    await page.locator('main a[href*="start="]').nth(1).click();
    await expect(page.getByRole("heading", { name: "Move to this time?" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Confirm new time" }).click();
    await expect(page.getByText("Your appointment has been moved to the new time.")).toBeVisible();
    expect(await page.locator("dl").innerText()).not.toBe(detail);

    await page.getByRole("link", { name: "Cancel appointment" }).click();
    await expect(page.getByRole("heading", { name: "Cancel this appointment?" })).toBeVisible();
    await page.getByRole("button", { name: "Yes, cancel appointment" }).click();
    await expect(page.getByText("Your appointment has been cancelled.")).toBeVisible();
    await expect(page.locator("dl")).toContainText("Cancelled");
    await expect(page.getByRole("link", { name: "Reschedule" })).toHaveCount(0);

    await page.goto("/en/account/appointments");
    await expect(page.getByText("You have no upcoming appointments.")).toBeVisible();
    await page.goto(`/en/doctors/${slug}?service=${chosen.service}&date=${chosen.date}`);
    await expect(page.locator(`a[href*="start=${encodeURIComponent(chosen.start)}"]`)).toHaveCount(
      1,
    );
  });

  test("sends anonymous visitors through sign in and back to the review step", async ({
    page,
  }, testInfo) => {
    const slug = doctorFor(doctors.anonymous, testInfo);
    const email = e2eEmail("anonymous");
    await createVerifiedAccount(page, email);
    await signOut(page);

    await page.goto(`/en/doctors/${slug}`);
    await page.locator(dateChips).nth(1).click();
    await page.waitForURL(/date=/);
    await page.locator(timeLinks).nth(2).click();
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fbook%3Fservice%3D/);

    await page.waitForLoadState("networkidle");
    await signIn(page, email);
    await expect(page).toHaveURL(/\/en\/book\?service=/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Review your appointment" }),
    ).toBeVisible();
    await confirmBooking(page);
  });

  test("lets only one of two patients take the same time", async ({ browser }, testInfo) => {
    const slug = doctorFor(doctors.race, testInfo);
    const firstContext = await browser.newContext();
    const secondContext = await browser.newContext();
    const first = await firstContext.newPage();
    const second = await secondContext.newPage();
    await createVerifiedAccount(first, e2eEmail("race-a"));
    await createVerifiedAccount(second, e2eEmail("race-b"), "Second Patient");

    await first.goto(`/en/doctors/${slug}`);
    await chooseSlot(first, 2, 1);
    await second.goto(first.url(), { waitUntil: "networkidle" });
    await first.waitForLoadState("networkidle");

    await first.getByRole("button", { name: "Confirm booking" }).click();
    await expect(first).toHaveURL(/notice=booked/);

    await second.getByRole("button", { name: "Confirm booking" }).click();
    await expect(second.getByRole("alert").filter({ hasText: /\S/ })).toHaveText(
      "That time is no longer available. Please choose another time.",
    );
    await expect(second).toHaveURL(/\/en\/book\?service=/);

    await second.reload({ waitUntil: "networkidle" });
    await expect(second.getByRole("button", { name: "Confirm booking" })).toHaveCount(0);
    await expect(second.getByRole("link", { name: "Choose another time" })).toBeVisible();

    await firstContext.close();
    await secondContext.close();
  });

  test("keeps appointments private between patients", async ({ browser }, testInfo) => {
    const slug = doctorFor(doctors.privacy, testInfo);
    const ownerContext = await browser.newContext();
    const strangerContext = await browser.newContext();
    const owner = await ownerContext.newPage();
    const stranger = await strangerContext.newPage();
    await createVerifiedAccount(owner, e2eEmail("owner"));
    await createVerifiedAccount(stranger, e2eEmail("stranger"), "Stranger");

    await owner.goto(`/en/doctors/${slug}`);
    await chooseSlot(owner, 2, 0);
    await confirmBooking(owner);
    const appointmentPath = new URL(owner.url()).pathname;

    expect((await stranger.goto(appointmentPath))?.status()).toBe(404);
    expect((await stranger.goto(`${appointmentPath}/reschedule`))?.status()).toBe(404);
    await stranger.goto("/en/account/appointments");
    await expect(stranger.getByRole("article")).toHaveCount(0);

    await ownerContext.close();
    await strangerContext.close();
  });

  test("rejects malformed and unknown booking links", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("links"));
    expect(
      (await page.goto("/en/book?service=not-a-uuid&start=2030-01-01T00:00:00.000Z"))?.status(),
    ).toBe(404);
    expect((await page.goto("/en/book"))?.status()).toBe(404);
    expect(
      (
        await page.goto(
          "/en/book?service=00000000-0000-4000-8000-000000000000&start=2030-01-01T00:00:00.000Z",
        )
      )?.status(),
    ).toBe(404);
    expect((await page.goto("/en/account/appointments/not-a-uuid"))?.status()).toBe(404);
  });

  test("shows a time that is not offered as unavailable", async ({ page }, testInfo) => {
    const slug = doctorFor(doctors.layout, testInfo);
    await createVerifiedAccount(page, e2eEmail("offgrid"));
    await page.goto(`/en/doctors/${slug}`);
    await chooseSlot(page, 2, 0);
    const url = new URL(page.url());
    url.searchParams.set("start", "2030-01-01T03:00:00.000Z");
    await page.goto(url.toString());
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText(
      "That time is no longer available. Please choose another time.",
    );
    await expect(page.getByRole("button", { name: "Confirm booking" })).toHaveCount(0);
  });
});

test.describe("availability display", () => {
  test("shows the next available time on search results", async ({ page }) => {
    await page.goto("/en/doctors?q=kadri");
    await expect(page.getByText(/^Next available: /)).toBeVisible();
  });

  test("localizes the slot picker", async ({ page }) => {
    await page.goto("/lv/doctors/anna-ozola");
    await expect(page.getByRole("heading", { name: "Pieejamie laiki" })).toBeVisible();
    await expect(page.getByText(/Laiki norādīti klīnikas laikā/)).toBeVisible();
  });

  test("lets visitors switch service and date without signing in", async ({ page }) => {
    await page.goto("/en/doctors/darius-vaitkus");
    const services = page.getByRole("link", { name: /Primary care physician · / });
    await expect(services).toHaveCount(2);
    await services.last().click();
    await expect(page).toHaveURL(/service=/);
    await page.locator(dateChips).nth(1).click();
    await expect(page.locator(dateChips).nth(1)).toHaveAttribute("aria-current", "date");
  });
});

test.describe("accessibility and layout", () => {
  test("has no violations or overflow on the booking pages", async ({ page }, testInfo) => {
    const slug = doctorFor(doctors.layout, testInfo);
    await createVerifiedAccount(page, e2eEmail("layout"));

    const checkPage = async () => {
      await expectNoAccessibilityViolations(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    };

    await page.goto(`/en/doctors/${slug}`, { waitUntil: "networkidle" });
    await checkPage();
    await chooseSlot(page, 2, 0);
    await page.waitForLoadState("networkidle");
    await checkPage();
    await confirmBooking(page);
    await page.waitForLoadState("networkidle");
    await checkPage();
    await page.goto("/en/account/appointments", { waitUntil: "networkidle" });
    await checkPage();
    await page.getByRole("link", { name: /^Dr\./ }).first().click();
    await page.getByRole("link", { name: "Reschedule" }).click();
    await expect(page).toHaveURL(/\/reschedule/);
    await page.waitForLoadState("networkidle");
    await checkPage();
  });
});
