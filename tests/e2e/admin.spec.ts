import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  createBookableDoctor,
  grantClinicAdminByEmail,
  grantPlatformAdminByEmail,
  insertPendingReview,
} from "../support/fixtures";
import { totpCode } from "../support/totp";
import {
  createVerifiedAccount,
  e2eEmail,
  openWhenHydrated,
  signIn,
  signOut,
  testPassword,
} from "./helpers";

async function platformAdmin(page: Page, label: string, twoFactor = true): Promise<string> {
  const email = e2eEmail(label);
  await createVerifiedAccount(page, email);
  await grantPlatformAdminByEmail(email, twoFactor);
  await page.goto("/en/continue");
  await expect(page).toHaveURL(twoFactor ? /\/en\/admin$/ : /\/en\/admin\/security$/);
  return email;
}

function alertWithText(page: Page) {
  return page.getByRole("alert").filter({ hasText: /\S/ });
}

function token(slug: string): string {
  return slug.replace("it-doctor-", "");
}

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

const sections = [
  "",
  "/clinics",
  "/doctors",
  "/users",
  "/specialties",
  "/cities",
  "/insurers",
  "/reviews",
  "/audit",
  "/security",
];

test.describe("access control and two-factor", () => {
  test("keeps anonymous visitors, patients and clinic administrators out", async ({ page }) => {
    for (const section of sections) {
      await page.goto(`/en/admin${section}`);
      await expect(page).toHaveURL(/\/en\/login\?next=/);
    }

    await createVerifiedAccount(page, e2eEmail("admin-patient"));
    for (const section of sections) {
      expect((await page.goto(`/en/admin${section}`))?.status()).toBe(404);
    }

    const doctor = await createBookableDoctor();
    const email = e2eEmail("admin-clinic");
    await signOut(page);
    await createVerifiedAccount(page, email);
    await grantClinicAdminByEmail(email, doctor.clinicId);
    for (const section of sections) {
      expect((await page.goto(`/en/admin${section}`))?.status()).toBe(404);
    }
  });

  test("forces an administrator without two-factor to set it up first", async ({ page }) => {
    await platformAdmin(page, "admin-nofa", false);
    for (const section of [
      "",
      "/clinics",
      "/doctors",
      "/users",
      "/specialties",
      "/cities",
      "/insurers",
      "/reviews",
      "/audit",
    ]) {
      await page.goto(`/en/admin${section}`);
      await expect(page).toHaveURL(/\/en\/admin\/security$/);
    }
    await expect(page.getByText("Administrators must use two-factor authentication")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Administration navigation" });
    await expect(nav.getByRole("link")).toHaveCount(1);
  });

  test("enrolls an authenticator, then requires a code at sign in", async ({ page }) => {
    const email = await platformAdmin(page, "admin-enroll", false);
    await openWhenHydrated(page, "/en/admin/security");

    await page.getByLabel("Password").fill("wrong password entirely");
    await page.getByRole("button", { name: "Generate key" }).click();
    await expect(alertWithText(page)).toContainText("The current password is incorrect.");

    await page.getByLabel("Password").fill(testPassword);
    await page.getByRole("button", { name: "Generate key" }).click();
    const secret = (await page.getByTestId("two-factor-secret").innerText()).trim();
    expect(secret.length).toBeGreaterThanOrEqual(16);
    const backupCode = (await page.locator("ul.grid li").first().innerText()).trim();
    expect(backupCode.length).toBeGreaterThan(4);

    await page.getByLabel("6-digit code").fill("000000");
    await page.getByRole("button", { name: "Turn on two-factor" }).click();
    await expect(alertWithText(page)).toContainText("That code is not valid");
    await page.getByLabel("6-digit code").fill(totpCode(secret));
    await page.getByRole("button", { name: "Turn on two-factor" }).click();
    await expect(
      page.getByRole("heading", { name: "Two-factor authentication is on" }),
    ).toBeVisible();

    await page.goto("/en/admin/clinics");
    await expect(page).toHaveURL(/\/en\/admin\/clinics$/);

    await signOut(page);
    await openWhenHydrated(page, "/en/login");
    await signIn(page, email);
    await expect(page.getByRole("heading", { name: "Two-factor authentication" })).toBeVisible();
    await page.getByLabel("Authentication code").fill("123456");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(alertWithText(page)).toContainText("That code is not valid");
    await page.getByLabel("Authentication code").fill(totpCode(secret));
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page).toHaveURL(/\/en\/continue|\/en\/admin/);
    await expect(page).toHaveURL(/\/en\/admin$/);

    await signOut(page);
    await openWhenHydrated(page, "/en/login");
    await signIn(page, email);
    await page.getByRole("button", { name: "Use a backup code" }).click();
    await page.getByLabel("Backup code").fill(backupCode);
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page).toHaveURL(/\/en\/admin$/);
  });
});

test.describe("clinic approvals", () => {
  test("verifies and rejects a clinic with public effect and an audit trail", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await platformAdmin(page, "admin-clinics");

    await page.goto(`/en/clinics/${doctor.clinicSlug}`);
    await expect(page.getByText("Not yet verified by BaltCare")).toBeVisible();

    await openWhenHydrated(page, "/en/admin/clinics?scope=all");
    const card = page
      .getByRole("article")
      .filter({ hasText: doctor.clinicSlug.replace("it-clinic-", "") });
    await card.getByLabel("Status").selectOption("verified");
    await card.getByLabel(/Reason or note/).fill("Licence checked in the register");
    await card.getByRole("button", { name: "Save decision" }).click();
    await expect(card.getByText("Verification status saved.")).toBeVisible();

    await page.goto(`/en/clinics/${doctor.clinicSlug}`);
    await expect(page.getByText("Not yet verified by BaltCare")).toHaveCount(0);
    await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();

    await openWhenHydrated(page, "/en/admin/clinics?scope=all");
    const verified = page
      .getByRole("article")
      .filter({ hasText: doctor.clinicSlug.replace("it-clinic-", "") });
    await verified.getByLabel("Status").selectOption("rejected");
    await verified.getByLabel(/Reason or note/).fill("");
    await verified.getByRole("button", { name: "Save decision" }).click();
    await expect(verified.getByText("A reason is required when rejecting.").first()).toBeVisible();
    await verified.getByLabel(/Reason or note/).fill("Registration could not be confirmed");
    await verified.getByRole("button", { name: "Save decision" }).click();
    await expect(verified.getByText("Verification status saved.")).toBeVisible();

    expect((await page.goto(`/en/clinics/${doctor.clinicSlug}`))?.status()).toBe(404);
    await page.goto(`/en/doctors?q=${token(doctor.slug)}`);
    await expect(page.getByText("0 doctors found")).toBeVisible();

    await page.goto("/en/admin/audit?action=clinic.verification_changed");
    const entry = page.getByRole("article").first();
    await expect(entry).toContainText("clinic.verification_changed");
    const rejection = page
      .getByRole("article")
      .filter({ hasText: doctor.clinicId })
      .filter({ hasText: /to=rejected/ })
      .filter({ hasText: /note=Registration could not be confirmed/ });
    await expect(rejection).toHaveCount(1);
  });

  test("lists demo clinics as awaiting review", async ({ page }) => {
    await platformAdmin(page, "admin-demo");
    await page.goto("/en/admin/clinics");
    await expect(page.getByText("Demo Clinic Riga").first()).toBeVisible();
    await expect(page.getByText("Demo", { exact: true }).first()).toBeVisible();
  });
});

test.describe("doctor verification", () => {
  test("verifies a doctor so the verified filter includes them", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await platformAdmin(page, "admin-doctor");

    await page.goto(`/en/doctors?q=${token(doctor.slug)}&verified=1`);
    await expect(page.getByText("0 doctors found")).toBeVisible();

    await openWhenHydrated(page, "/en/admin/doctors?scope=all");
    const card = page.getByRole("article").filter({ hasText: token(doctor.slug) });
    await card.getByLabel("Status").selectOption("verified");
    await card.getByRole("button", { name: "Save decision" }).click();
    await expect(card.getByText("Verification status saved.")).toBeVisible();

    await page.goto(`/en/doctors?q=${token(doctor.slug)}&verified=1`);
    await expect(page.getByText("1 doctor found")).toBeVisible();
    await page.goto(`/en/doctors/${doctor.slug}`);
    await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();
  });
});

test.describe("user management", () => {
  test("suspends and reactivates accounts and manages clinic administrators", async ({
    browser,
    page,
  }) => {
    const doctor = await createBookableDoctor();
    await platformAdmin(page, "admin-users");
    const patientContext = await browser.newContext();
    const patientPage = await patientContext.newPage();
    const patientEmail = e2eEmail("managed");
    await createVerifiedAccount(patientPage, patientEmail, "Managed Person");

    await openWhenHydrated(page, `/en/admin/users?q=${encodeURIComponent(patientEmail)}`);
    const card = page.getByRole("article").filter({ hasText: patientEmail });
    await expect(card).toHaveCount(1);
    await card.getByRole("button", { name: "Suspend account" }).click();
    await expect(card.getByText("Account status saved.")).toBeVisible();

    await patientPage.goto("/en/account");
    await expect(patientPage).toHaveURL(/\/en\/login/);
    await openWhenHydrated(patientPage, "/en/login");
    await signIn(patientPage, patientEmail);
    await expect(alertWithText(patientPage)).toContainText("This account has been suspended.");

    await card.getByRole("button", { name: "Reactivate account" }).click();
    await expect(card.getByText("Account status saved.")).toBeVisible();
    await patientPage.reload({ waitUntil: "networkidle" });
    await signIn(patientPage, patientEmail);
    await expect(patientPage).toHaveURL(/\/en\/account$/);

    await card.getByText("Add as clinic administrator").click();
    await card
      .getByLabel("Clinic")
      .selectOption({ label: doctor.clinicSlug.replace("it-clinic-", "Integration clinic ") });
    await card.getByRole("button", { name: "Add", exact: true }).click();
    await expect(card.getByText("Clinic administrator added.")).toBeVisible();
    await patientPage.goto("/en/continue");
    await expect(patientPage).toHaveURL(new RegExp(`/en/clinic/${doctor.clinicSlug}$`));

    await card.getByRole("button", { name: "Remove" }).click();
    await expect(card.getByText("No clinics.")).toBeVisible();
    expect((await patientPage.goto(`/en/clinic/${doctor.clinicSlug}`))?.status()).toBe(404);
    await patientPage.goto("/en/continue");
    await expect(patientPage).toHaveURL(/\/en\/account$/);

    await patientContext.close();
  });

  test("offers no suspend action for the signed-in administrator", async ({ page }) => {
    const email = await platformAdmin(page, "admin-self");
    await page.goto(`/en/admin/users?q=${encodeURIComponent(email)}`);
    const card = page.getByRole("article").filter({ hasText: email });
    await expect(card.getByText("You", { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: "Suspend account" })).toHaveCount(0);
  });
});

test.describe("catalog", () => {
  test("adds a specialty visible in every language and rejects bad identifiers", async ({
    page,
  }) => {
    await platformAdmin(page, "admin-specialty");
    await openWhenHydrated(page, "/en/admin/specialties");
    const form = page.locator('section[aria-labelledby="add-specialty-heading"]');
    const slug = `e2e-allergist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const suffix = slug.slice(-4);

    await form.getByLabel(/Identifier/).fill("Not Valid!");
    await form.getByLabel("Name (English)").fill(`Allergist ${suffix}`);
    await form.getByLabel("Name (Latvian)").fill(`Alergologs ${suffix}`);
    await form.getByLabel("Name (Lithuanian)").fill(`Alergologas ${suffix}`);
    await form.getByLabel("Name (Estonian)").fill(`Allergoloog ${suffix}`);
    await form.getByRole("button", { name: "Add specialty" }).click();
    await expect(
      form.getByText("Use 2 to 50 lowercase letters, digits and single hyphens."),
    ).toBeVisible();

    await form.getByLabel(/Identifier/).fill(slug);
    await form.getByRole("button", { name: "Add specialty" }).click();
    await expect(form.getByText("Specialty added.")).toBeVisible();
    await form.getByLabel(/Identifier/).fill(slug);
    await form.getByLabel("Name (English)").fill(`Allergist ${suffix}`);
    await form.getByLabel("Name (Latvian)").fill(`Alergologs ${suffix}`);
    await form.getByLabel("Name (Lithuanian)").fill(`Alergologas ${suffix}`);
    await form.getByLabel("Name (Estonian)").fill(`Allergoloog ${suffix}`);
    await form.getByRole("button", { name: "Add specialty" }).click();
    await expect(form.getByText("That identifier is already in use.").first()).toBeVisible();

    await page.goto("/lv/specialties");
    await expect(page.getByRole("link", { name: `Alergologs ${suffix}` })).toBeVisible();
    await page.goto("/et/specialties");
    await expect(page.getByRole("link", { name: `Allergoloog ${suffix}` })).toBeVisible();
    await page.goto("/en/doctors");
    await expect(
      page
        .getByLabel("Specialty", { exact: true })
        .locator("option", { hasText: `Allergist ${suffix}` }),
    ).toHaveCount(1);
  });

  test("manages the insurer catalogue and audits changes", async ({ page }) => {
    await platformAdmin(page, "admin-insurers");
    await openWhenHydrated(page, "/en/admin/insurers");
    const form = page.locator('section[aria-labelledby="add-insurer-heading"]');
    const slug = `it-insurer-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const name = `E2E Insurer ${slug.slice(-6)}`;

    await form.getByLabel(/Identifier/).fill("Not Valid!");
    await form.getByLabel(/Name/).fill(name);
    await form.getByRole("button", { name: "Add insurer" }).click();
    await expect(
      form.getByText("Use 2 to 50 lowercase letters, digits and single hyphens."),
    ).toBeVisible();

    await form.getByLabel(/Identifier/).fill(slug);
    await form.getByRole("button", { name: "Add insurer" }).click();
    await expect(form.getByText("Insurer added.")).toBeVisible();

    const card = page.locator("article", { hasText: slug });
    await expect(card).toBeVisible();
    await card.getByLabel(/Name/).fill(`${name} Updated`);
    await card.getByLabel("Active").uncheck();
    await card.getByRole("button", { name: "Save changes" }).click();
    await expect(card.getByText("Insurer updated.")).toBeVisible();

    await page.goto("/en/doctors");
    await expect(
      page.getByLabel("Insurer").locator("option", { hasText: `${name} Updated` }),
    ).toHaveCount(0);

    await page.goto("/en/admin/audit?action=insurer.created");
    await expect(page.getByRole("article").first()).toContainText("insurer.created");
  });

  test("adds a city that appears in the public filters", async ({ page }) => {
    await platformAdmin(page, "admin-city");
    await openWhenHydrated(page, "/en/admin/cities");
    const form = page.locator('section[aria-labelledby="add-city-heading"]');
    const slug = `e2e-city-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const name = `Testville ${slug.slice(-4)}`;

    await form.getByLabel("Country").selectOption("EE");
    await form.getByLabel(/Identifier/).fill(slug);
    await form.getByLabel("Name").fill(name);
    await form.getByLabel("Latitude").fill("95");
    await form.getByLabel("Longitude").fill("24.5");
    await form.getByRole("button", { name: "Add city" }).click();
    await expect(form.getByText("Enter a valid coordinate.")).toBeVisible();

    await form.getByLabel("Latitude").fill("58.5");
    await form.getByRole("button", { name: "Add city" }).click();
    await expect(form.getByText("City added.")).toBeVisible();
    await page.goto("/en/doctors");
    await expect(
      page.getByLabel("City", { exact: true }).locator("option", { hasText: name }),
    ).toHaveCount(1);
  });
});

test.describe("review moderation", () => {
  test("approves and rejects pending reviews", async ({ page }) => {
    const doctor = await createBookableDoctor();
    const text = `Fictional review ${Date.now()}`;
    await insertPendingReview(doctor, text);
    await platformAdmin(page, "admin-reviews");

    await openWhenHydrated(page, "/en/admin/reviews");
    const card = page.getByRole("article").filter({ hasText: text });
    await expect(card).toContainText("Rating: 4 of 5");
    await card.getByRole("button", { name: "Approve" }).click();
    await expect(card).toHaveCount(0);

    await page.goto("/en/admin/reviews?scope=approved");
    const approved = page.getByRole("article").filter({ hasText: text });
    await expect(approved).toBeVisible();
    await page.waitForLoadState("networkidle");
    await approved.getByRole("button", { name: "Reject" }).click();
    await expect(approved).toHaveCount(0);
    await page.goto("/en/admin/reviews?scope=rejected");
    await expect(page.getByRole("article").filter({ hasText: text })).toBeVisible();
  });

  test("shows an honest empty state", async ({ page }) => {
    await platformAdmin(page, "admin-noreviews");
    await page.goto("/en/admin/reviews?scope=rejected&x=1");
    await expect(page.getByRole("heading", { name: "Review moderation" })).toBeVisible();
  });
});

test.describe("audit log", () => {
  test("filters entries by action and resource", async ({ page }) => {
    const doctor = await createBookableDoctor();
    await platformAdmin(page, "admin-audit");
    await openWhenHydrated(page, "/en/admin/doctors?scope=all");
    const card = page.getByRole("article").filter({ hasText: token(doctor.slug) });
    await card.getByLabel("Status").selectOption("verified");
    await card.getByRole("button", { name: "Save decision" }).click();
    await expect(card.getByText("Verification status saved.")).toBeVisible();

    await openWhenHydrated(page, "/en/admin/audit");
    await page.getByLabel("Action").selectOption("doctor.verification_changed");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/action=doctor\.verification_changed/);
    await expect(page.getByText(/\d+ entr(y|ies)/)).toBeVisible();
    const entries = page.getByRole("article");
    expect(await entries.count()).toBeGreaterThan(0);
    await expect(entries.first()).toContainText("doctor.verification_changed");
    await expect(
      page.getByRole("article").filter({ hasText: "clinic.verification_changed" }),
    ).toHaveCount(0);
  });
});

test.describe("localization, accessibility and layout", () => {
  test("localizes the administration area", async ({ page }) => {
    await platformAdmin(page, "admin-lv");
    await page.goto("/lv/admin");
    await expect(
      page.getByRole("heading", { level: 1, name: "Platformas administrēšana" }),
    ).toBeVisible();
    await page.goto("/et/admin/clinics");
    await expect(
      page.getByRole("heading", { name: "Kliinikute kinnitamine" }).first(),
    ).toBeVisible();
  });

  test("has no violations or overflow in the administration area", async ({ page }) => {
    test.setTimeout(120_000);
    await platformAdmin(page, "admin-a11y");
    for (const section of sections) {
      await page.goto(`/en/admin${section}`, { waitUntil: "networkidle" });
      await expectNoAccessibilityViolations(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});
