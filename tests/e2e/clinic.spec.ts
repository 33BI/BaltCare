import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  bookFarSlot,
  createBookableDoctor,
  grantClinicAdminByEmail,
  insertPastAppointment,
  type BookableDoctor,
} from "../support/fixtures";
import { createVerifiedAccount, e2eEmail, signIn, signOut } from "./helpers";

async function clinicAdminFor(page: Page, doctor: BookableDoctor, label: string): Promise<void> {
  const email = e2eEmail(label);
  await createVerifiedAccount(page, email);
  await grantClinicAdminByEmail(email, doctor.clinicId);
  await page.goto("/en/continue");
  await expect(page).toHaveURL(new RegExp(`/en/clinic/${doctor.clinicSlug}$`));
}

function workspace(doctor: BookableDoctor, section = ""): string {
  return `/en/clinic/${doctor.clinicSlug}${section}`;
}

function alertWithText(page: Page) {
  return page.getByRole("alert").filter({ hasText: /\S/ });
}

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

async function hydrated(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "networkidle" });
}

test.describe("access control", () => {
  test("keeps anonymous visitors and patients out of every workspace page", async ({ page }) => {
    const doctor = await createBookableDoctor();

    for (const section of [
      "",
      "/appointments",
      "/calendar",
      "/doctors",
      "/services",
      "/availability",
      "/profile",
      "/settings",
    ]) {
      await page.goto(workspace(doctor, section));
      await expect(page).toHaveURL(/\/en\/login\?next=/);
    }
    await page.goto("/en/clinic");
    await expect(page).toHaveURL(/\/en\/login/);

    await createVerifiedAccount(page, e2eEmail("patient-only"));
    for (const section of [
      "",
      "/appointments",
      "/doctors",
      "/services",
      "/availability",
      "/profile",
      "/settings",
    ]) {
      expect((await page.goto(workspace(doctor, section)))?.status()).toBe(404);
    }
    expect((await page.goto("/en/clinic"))?.status()).toBe(404);
  });

  test("hides another clinic's workspace from a clinic administrator", async ({ page }) => {
    const own = await createBookableDoctor();
    const other = await createBookableDoctor();
    await clinicAdminFor(page, own, "admin-own");

    for (const section of [
      "",
      "/appointments",
      "/calendar",
      "/doctors",
      "/services",
      "/availability",
      "/profile",
      "/settings",
    ]) {
      expect((await page.goto(workspace(other, section)))?.status()).toBe(404);
    }
    expect((await page.goto(workspace(own)))?.status()).toBe(200);
  });

  test("sends clinic administrators to the workspace instead of the patient area", async ({
    page,
  }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-continue");

    await page.goto("/en/account");
    await expect(page).toHaveURL(new RegExp(`/en/clinic/${doctor.clinicSlug}$`));
    await expect(page.getByRole("link", { name: "Clinic workspace" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "My account" })).toHaveCount(0);
  });

  test("returns to the workspace after signing in again", async ({ page }) => {
    const doctor = await createBookableDoctor();
    const email = e2eEmail("admin-signin");
    await createVerifiedAccount(page, email);
    await grantClinicAdminByEmail(email, doctor.clinicId);
    await page.goto("/en/continue");
    await signOut(page);

    await hydrated(page, "/en/login");
    await signIn(page, email);
    await expect(page).toHaveURL(new RegExp(`/en/clinic/${doctor.clinicSlug}$`));
  });
});

test.describe("appointments and calendar", () => {
  test("shows booked appointments, cancels one and records outcomes", async ({ page }) => {
    const doctor = await createBookableDoctor();
    const { appointmentId } = await bookFarSlot(doctor);
    await insertPastAppointment(doctor);
    await clinicAdminFor(page, doctor, "admin-appointments");

    await expect(page.getByText("Appointments today")).toBeVisible();
    await page.goto(workspace(doctor, "/appointments"));
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByText("Integration Patient")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark completed" })).toHaveCount(0);

    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Cancel appointment" }).click();
    await expect(page.getByRole("article")).toHaveCount(0);
    expect(appointmentId).toBeTruthy();

    await page.goto(workspace(doctor, "/appointments?scope=past"));
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByText("Cancelled")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Mark completed" }).click();
    await expect(page.getByText("Completed")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mark completed" })).toHaveCount(0);
  });

  test("lists appointments by day and week and moves through the calendar", async ({ page }) => {
    const doctor = await createBookableDoctor();
    const { startsAt } = await bookFarSlot(doctor);
    await clinicAdminFor(page, doctor, "admin-calendar");
    const date = startsAt.toISOString().slice(0, 10);

    await page.goto(workspace(doctor, `/calendar?view=day&date=${date}`));
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByRole("link", { name: "Next" }).click();
    await expect(page.getByText("No appointments.")).toBeVisible();

    await page.goto(workspace(doctor, `/calendar?view=week&date=${date}`));
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 3 }).first()).toBeVisible();
    await page.getByRole("link", { name: "Previous" }).click();
    await expect(page).toHaveURL(/view=week/);
  });
});

test.describe("doctors", () => {
  test("adds a doctor, shows it as unverified and edits it", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-doctors");
    await hydrated(page, workspace(doctor, "/doctors"));

    const form = page.locator('section[aria-labelledby="add-doctor-heading"]');
    await form.getByLabel("Name").fill("Dr. Jānis Ābols");
    await form.getByLabel("Professional title").fill("Dermatologist");
    await form.getByRole("button", { name: "Add doctor" }).click();
    await expect(form.getByText("Select at least one specialty.")).toBeVisible();
    await expect(form.getByText("Select at least one language.")).toBeVisible();

    await form.getByLabel("Years of experience").fill("9");
    await form.getByLabel("Biography").fill("Fictional doctor created in an end to end test.");
    await form.getByRole("checkbox", { name: "Dermatologist" }).check();
    await form.getByRole("checkbox", { name: "Latvian" }).check();
    await form.getByRole("button", { name: "Add doctor" }).click();
    await expect(form.getByText(/Doctor added/)).toBeVisible();

    const created = page.getByRole("article").filter({ hasText: "Dr. Jānis Ābols" });
    await expect(created).toBeVisible();
    await expect(created.getByText("Not yet verified")).toBeVisible();

    await created.getByText("Edit doctor").click();
    await created.getByLabel("Name").fill("Dr. Jānis Ābols Jr.");
    await created.getByRole("button", { name: "Save doctor" }).click();
    await expect(created.getByText("Doctor saved.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dr. Jānis Ābols Jr." })).toBeVisible();
  });
});

test.describe("services and prices", () => {
  test("adds, prices, validates and hides a service", async ({ page }) => {
    const doctor = await createBookableDoctor({ priceCents: 4000 });
    await clinicAdminFor(page, doctor, "admin-services");
    await hydrated(page, workspace(doctor, "/services"));

    const form = page.locator('section[aria-labelledby="add-service-heading"]');
    await form.getByLabel("Service name").fill("Video check-up");
    await form.getByLabel("Consultation type").selectOption("video");
    await form.getByLabel("Duration (minutes)").fill("20");
    await form.getByLabel("Price (€)").fill("free");
    await form.getByRole("button", { name: "Add service" }).click();
    await expect(form.getByText("Enter a price in euros, for example 45 or 45.50.")).toBeVisible();

    await form.getByLabel("Price (€)").fill("55,50");
    await form.getByRole("button", { name: "Add service" }).click();
    await expect(form.getByText("Service added.")).toBeVisible();
    await expect(page.getByRole("article").filter({ hasText: "Video check-up" })).toContainText(
      "€55.50",
    );

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByRole("main").getByText("Video check-up").first()).toBeVisible();

    await hydrated(page, workspace(doctor, "/services"));
    const original = page.getByRole("article").filter({ hasText: "Consultation" }).first();
    await original.getByText("Edit service").click();
    await original.getByLabel("Price (€)").fill("65");
    await original.getByLabel("Available for booking").uncheck();
    await original.getByRole("button", { name: "Save service" }).click();
    await expect(original.getByText("Service saved.")).toBeVisible();
    await expect(original).toContainText("Hidden from booking");
    await expect(original).toContainText("€65");

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByRole("main").getByText("€65")).toHaveCount(0);
  });
});

test.describe("availability and public booking", () => {
  test("changes the public schedule when working hours change", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-hours");
    await hydrated(page, workspace(doctor, "/availability"));

    for (let remaining = 7; remaining > 0; remaining -= 1) {
      await page.getByRole("button", { name: "Remove" }).first().click();
      await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(remaining - 1);
    }
    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByText(/No available times in the next 21 days/)).toBeVisible();

    await hydrated(page, workspace(doctor, "/availability"));
    const form = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Add hours" }) });
    await form.getByLabel("Weekday").selectOption("3");
    await form.getByLabel("From").fill("10:00");
    await form.getByLabel("To").fill("12:00");
    await form.getByRole("button", { name: "Add hours" }).click();
    await expect(form.getByText(/Working hours added/)).toBeVisible();

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.locator('main a[href*="date="]').first()).toContainText("Wed");
    const times = await page.locator('main a[href*="/book?service="]').allTextContents();
    expect(times.length).toBeGreaterThan(0);
    expect(times.every((time) => ["10:00", "10:30", "11:00", "11:30"].includes(time.trim()))).toBe(
      true,
    );
  });

  test("rejects overlapping and reversed hours with clear messages", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-overlap");
    await hydrated(page, workspace(doctor, "/availability"));

    const form = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Add hours" }) });
    await form.getByLabel("Weekday").selectOption("1");
    await form.getByLabel("From").fill("11:00");
    await form.getByLabel("To").fill("10:00");
    await form.getByRole("button", { name: "Add hours" }).click();
    await expect(form.getByText("The end time must be after the start time.")).toBeVisible();

    await form.getByLabel("To").fill("13:00");
    await form.getByRole("button", { name: "Add hours" }).click();
    await expect(alertWithText(page).first()).toContainText("overlap existing working hours");
  });

  test("blocks a day with time off and warns about existing appointments", async ({ page }) => {
    const doctor = await createBookableDoctor();
    const { startsAt } = await bookFarSlot(doctor);
    await clinicAdminFor(page, doctor, "admin-timeoff");

    await page.goto(`/en/doctors/${doctor.slug}`);
    const publicDates = await page
      .locator('main a[href*="date="]')
      .evaluateAll((links) =>
        links.map((link) => new URL((link as HTMLAnchorElement).href).searchParams.get("date")),
      );
    const day = startsAt.toISOString().slice(0, 10);
    expect(publicDates.length).toBeGreaterThan(1);
    const blockedDate = publicDates.find((date) => date === day) ?? publicDates[1];
    const next = new Date(`${blockedDate}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);

    await hydrated(page, workspace(doctor, "/availability"));
    const form = page
      .locator("form")
      .filter({ has: page.getByRole("button", { name: "Add time off" }) });
    await form.getByLabel("Type").selectOption("holiday");
    await form.getByLabel("Starts").fill(`${blockedDate}T00:00`);
    await form.getByLabel("Ends").fill(`${next.toISOString().slice(0, 10)}T00:00`);
    await form.getByRole("button", { name: "Add time off" }).click();
    await expect(form.getByText(/Time off added/)).toBeVisible();
    if (blockedDate === day) {
      await expect(form.getByText(/1 existing appointment overlaps it/)).toBeVisible();
    }
    await expect(page.getByText("Holiday:").first()).toBeVisible();

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.locator(`main a[href*="date=${blockedDate}"]`)).toHaveCount(0);

    await hydrated(page, workspace(doctor, "/availability"));
    await page.getByRole("button", { name: "Remove" }).last().click();
    await expect(page.getByText("No upcoming time off.")).toBeVisible();
    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.locator(`main a[href*="date=${blockedDate}"]`)).toHaveCount(1);
  });
});

test.describe("clinic profile and settings", () => {
  test("updates the public clinic page", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-profile");
    await hydrated(page, workspace(doctor, "/profile"));

    await page.getByLabel("Display name").fill("Renamed Test Clinic");
    await page.getByLabel("Address").fill("Brīvības iela 100");
    await page.getByLabel("Phone (optional)").fill("not a phone");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Enter a valid phone number.")).toBeVisible();

    await page.getByLabel("Phone (optional)").fill("+371 20 123 456");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByText("Clinic profile saved.")).toBeVisible();

    await page.goto(`/en/clinics/${doctor.clinicSlug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Renamed Test Clinic");
    await expect(page.getByText("+371 20 123 456")).toBeVisible();
  });

  test("shows time zone, verification and administrators", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-settings");
    await page.goto(workspace(doctor, "/settings"));
    await expect(page.getByText("Europe/Riga")).toBeVisible();
    await expect(page.getByText("Awaiting verification").first()).toBeVisible();
    await expect(page.getByText("Anna Krišjāne")).toBeVisible();
  });

  test("localizes the workspace", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await clinicAdminFor(page, doctor, "admin-localized");
    await page.goto(`/lv/clinic/${doctor.clinicSlug}/availability`);
    await expect(page.getByRole("heading", { name: "Nedēļas darba laiks" })).toBeVisible();
    await page.goto(`/et/clinic/${doctor.clinicSlug}/services`);
    await expect(page.getByRole("heading", { name: "Teenused ja hinnad" })).toBeVisible();
  });
});

test.describe("accessibility and layout", () => {
  test("has no violations or overflow in the workspace", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await bookFarSlot(doctor);
    await clinicAdminFor(page, doctor, "admin-a11y");

    for (const section of [
      "",
      "/appointments",
      "/calendar?view=week",
      "/doctors",
      "/services",
      "/availability",
      "/profile",
      "/settings",
    ]) {
      await page.goto(workspace(doctor, section), { waitUntil: "networkidle" });
      await expectNoAccessibilityViolations(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});
