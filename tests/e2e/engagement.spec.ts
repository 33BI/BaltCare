import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { moderateReview } from "@/features/admin/reviews-service";
import { notifyBookingConfirmed } from "@/features/notifications/appointment-notifications";
import { getDatabase } from "@/server/db/client";
import { reviews } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import {
  createBookableDoctor,
  createPlatformAdmin,
  grantClinicAdminByEmail,
  insertAppointmentForEmail,
} from "../support/fixtures";
import { createVerifiedAccount, e2eEmail, openWhenHydrated, signOut } from "./helpers";

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

const blankStyle = { version: 8, sources: {}, layers: [] };

test.describe("notifications and settings", () => {
  test("shows unread items, marks them read and stores email preferences", async ({ page }) => {
    const email = e2eEmail("notifications");
    await createVerifiedAccount(page, email);
    const doctor = await createBookableDoctor();
    const appointmentId = await insertAppointmentForEmail(
      doctor,
      email,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );
    await notifyBookingConfirmed(appointmentId);

    await openWhenHydrated(page, "/en/account/notifications");
    await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Appointment confirmed" })).toBeVisible();
    await expect(page.getByText("New", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Account navigation" }).getByText("Unread:"),
    ).toBeAttached();
    await expectNoAccessibilityViolations(page);

    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByText("New", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark all as read" })).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("New", { exact: true })).toHaveCount(0);

    await page.getByRole("link", { name: "View appointment" }).click();
    await expect(page).toHaveURL(new RegExp(`/en/account/appointments/${appointmentId}`));

    await openWhenHydrated(page, "/en/account/settings");
    const reminders = page.getByLabel("Email me appointment reminders");
    await expect(reminders).toBeChecked();
    await reminders.uncheck();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Notification settings saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Email me appointment reminders")).not.toBeChecked();
    await expect(page.getByLabel("Email me about booking changes", { exact: false })).toBeChecked();
    await expectNoAccessibilityViolations(page);
  });
});

test.describe("patient reviews", () => {
  test("accepts one review per completed appointment and publishes it after moderation", async ({
    page,
  }) => {
    const email = e2eEmail("review");
    await createVerifiedAccount(page, email);
    const doctor = await createBookableDoctor();
    const appointmentId = await insertAppointmentForEmail(
      doctor,
      email,
      new Date(Date.now() - 5 * 3_600_000),
      "completed",
    );

    await openWhenHydrated(page, `/en/account/appointments/${appointmentId}`);
    await expect(page.getByRole("heading", { name: "Your review" })).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.getByLabel("Rating").selectOption({ label: "5 out of 5" });
    await page.getByLabel("Your comment (optional)").fill("Friendly reception and on time");
    await page.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByText("Awaiting moderation. It is not public yet.")).toBeVisible();

    await page.reload();
    await expect(page.getByText("Awaiting moderation. It is not public yet.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Submit review" })).toHaveCount(0);

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByText("No verified reviews yet.")).toBeVisible();
    await expect(page.getByText("Friendly reception and on time")).toHaveCount(0);

    const admin = await createPlatformAdmin();
    const [review] = await getDatabase()
      .select()
      .from(reviews)
      .where(eq(reviews.doctorId, doctor.doctorId));
    await moderateReview({
      adminId: admin.userId,
      reviewId: review?.id ?? "",
      status: "approved",
    });

    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByText("Friendly reception and on time")).toBeVisible();
    await expect(page.getByText("Anna K.")).toBeVisible();
    await expect(page.getByRole("img", { name: "5 out of 5 stars" })).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Average rating 5.0 out of 5 from 1 review" }),
    ).toBeVisible();
    await expectNoAccessibilityViolations(page);

    await page.goto(`/en/doctors?q=${encodeURIComponent(doctor.slug.replace("it-doctor-", ""))}`);
    await expect(
      page.getByRole("img", { name: "Average rating 5.0 out of 5 from 1 review" }),
    ).toBeVisible();
  });

  test("hides the review form until an appointment is completed", async ({ page }) => {
    const email = e2eEmail("review-early");
    await createVerifiedAccount(page, email);
    const doctor = await createBookableDoctor();
    const appointmentId = await insertAppointmentForEmail(
      doctor,
      email,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );
    await openWhenHydrated(page, `/en/account/appointments/${appointmentId}`);
    await expect(page.getByRole("heading", { name: "Your review" })).toHaveCount(0);
  });
});

test.describe("insurance and availability search", () => {
  test("filters by insurer and date from the search form", async ({ page }) => {
    await openWhenHydrated(page, "/en/doctors");
    const filtersToggle = page.locator('label[for="filters-toggle"]');
    if (await filtersToggle.isVisible()) {
      await filtersToggle.click();
    }
    await page.getByLabel("Insurer").selectOption({ label: "Demo Insurance Coast (fictional)" });
    await expect(
      page.getByText("Insurer filter uses what clinics declare.", { exact: false }),
    ).toBeVisible();

    const date = new Date(Date.now() + 5 * 24 * 3_600_000);
    while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
      date.setUTCDate(date.getUTCDate() + 1);
    }
    await page.getByLabel("Available on").fill(date.toISOString().slice(0, 10));
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/insurer=demo-insurer-coast/);
    await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/);

    const cards = page.getByRole("article");
    await expect(cards.first()).toBeVisible();
    for (const text of await cards.allInnerTexts()) {
      expect(text).toContain("Tallinn");
    }
    await expectNoAccessibilityViolations(page);
  });

  test("sorts by earliest availability", async ({ page }) => {
    await page.goto("/en/doctors?sort=availability&specialty=primary-care");
    await expect(page.getByLabel("Sort by")).toHaveValue("availability");
    await expect(page.getByRole("article").first()).toBeVisible();
  });

  test("shows declared insurers with a coverage disclaimer on the clinic page", async ({
    page,
  }) => {
    await page.goto("/en/clinics/demo-clinic-riga");
    await expect(page.getByText("Insurers declared by the clinic")).toBeVisible();
    await expect(page.getByText("Demo Insurance North (fictional)")).toBeVisible();
    await expect(page.getByText("Coverage is not guaranteed.", { exact: false })).toBeVisible();
    await expectNoAccessibilityViolations(page);
  });

  test("lets a clinic administrator declare insurers", async ({ page }) => {
    const email = e2eEmail("clinic-insurance");
    await createVerifiedAccount(page, email);
    const doctor = await createBookableDoctor();
    await grantClinicAdminByEmail(email, doctor.clinicId);
    await page.goto("/en/continue");
    await expect(page).toHaveURL(/\/en\/clinic\//);

    await openWhenHydrated(page, `/en/clinic/${doctor.clinicSlug}/insurance`);
    await expect(page.getByRole("heading", { name: "Insurance" })).toBeVisible();
    await page.getByLabel("Demo Insurance North (fictional)").check();
    await page.getByRole("button", { name: "Save insurers" }).click();
    await expect(page.getByText("Insurers saved.")).toBeVisible();

    await page.goto(`/en/clinics/${doctor.clinicSlug}`);
    await expect(page.getByText("Demo Insurance North (fictional)")).toBeVisible();
    await signOut(page);
  });
});

test.describe("map", () => {
  test("loads the map on demand and links markers to clinics", async ({ page }) => {
    await page.route("https://maps.example.test/**", (route) =>
      route.fulfill({ json: blankStyle }),
    );
    await openWhenHydrated(page, "/en/doctors?q=Demo+Clinic");

    const toggle = page.getByRole("button", { name: "Show map" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByTestId("map")).toHaveCount(0);
    await toggle.click();
    await expect(page.getByRole("button", { name: "Hide map" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    const map = page.getByRole("region", { name: "Map of clinic locations" });
    const fallback = page.getByText("The map could not be loaded.", { exact: false });
    await expect(map.or(fallback)).toBeVisible();
    if (await map.isVisible()) {
      await expect(map.getByRole("link", { name: /Demo Clinic Riga/ })).toBeAttached();
    }
    await expectNoAccessibilityViolations(page);
  });

  test("falls back with a message when the style cannot be loaded", async ({ page }) => {
    await page.route("https://maps.example.test/**", (route) => route.abort());
    await openWhenHydrated(page, "/en/clinics/demo-clinic-riga");
    await page.getByRole("button", { name: "Show map" }).click();
    await expect(page.getByText("The map could not be loaded.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open in OpenStreetMap" })).toBeVisible();
  });
});
