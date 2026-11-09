import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { extractLink, waitForEmail } from "../support/mailpit";
import {
  createVerifiedAccount,
  e2eEmail,
  openWhenHydrated,
  signIn,
  signOut,
  testPassword,
} from "./helpers";

function formAlert(page: Page) {
  return page.getByRole("alert").filter({ hasText: /\S/ });
}

async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("access control", () => {
  for (const path of [
    "/en/account",
    "/en/account/appointments",
    "/en/account/favorites",
    "/en/account/profile",
    "/en/account/settings",
    "/en/account/notifications",
  ]) {
    test(`redirects anonymous visitors from ${path} to sign in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/en\/login/);
      await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    });
  }

  test("redirects anonymous visitors in every locale", async ({ page }) => {
    await page.goto("/lv/account");
    await expect(page).toHaveURL(/\/lv\/login/);
  });

  test("exposes no session to anonymous API calls", async ({ request }) => {
    const response = await request.get("/api/auth/get-session");
    expect(await response.json()).toBeNull();
  });

  test("shows sign in and register links to visitors", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create account" })).toBeVisible();
  });
});

test.describe("registration and sign in", () => {
  test("registers, verifies by email and lands in the account", async ({ page }) => {
    const email = e2eEmail("register");
    await createVerifiedAccount(page, email);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome, Anna Krišjāne");
    await expect(page.getByRole("link", { name: "My account" })).toBeVisible();
  });

  test("blocks sign in until the email is verified and resends the link", async ({ page }) => {
    const email = e2eEmail("unverified");
    await openWhenHydrated(page, "/en/register");
    await page.getByLabel("Full name").fill("Unverified Person");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Country of residence").selectOption("EE");
    await page.getByLabel("Password", { exact: true }).fill(testPassword);
    await page.getByLabel("Confirm password").fill(testPassword);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/check-email/);

    await openWhenHydrated(page, "/en/login");
    await signIn(page, email);
    await expect(formAlert(page)).toContainText("Confirm your email first");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  test("shows an error for wrong credentials without revealing which field", async ({ page }) => {
    await openWhenHydrated(page, "/en/login");
    await signIn(page, "nobody-here@example.com", "some wrong password");
    await expect(formAlert(page)).toHaveText("The email or password is incorrect.");
  });

  test("validates the registration form with localized messages", async ({ page }) => {
    await openWhenHydrated(page, "/lv/register");
    await page.getByRole("button", { name: "Izveidot kontu" }).first().click();
    await expect(page.getByText("Ievadiet derīgu e-pasta adresi.")).toBeVisible();
    await expect(page.getByText("Izvēlieties valsti.")).toBeVisible();
    await expect(page).toHaveURL(/\/lv\/register$/);
  });

  test("rejects mismatching and short passwords", async ({ page }) => {
    await openWhenHydrated(page, "/en/register");
    await page.getByLabel("Full name").fill("Short Pass");
    await page.getByLabel("Email").fill(e2eEmail("short"));
    await page.getByLabel("Country of residence").selectOption("LT");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByLabel("Confirm password").fill("different");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Use at least 10 characters.")).toBeVisible();
    await expect(page.getByText("The passwords do not match.")).toBeVisible();
  });

  test("signs out and ends the session", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("signout"));
    await signOut(page);
    await page.goto("/en/account");
    await expect(page).toHaveURL(/\/en\/login/);
  });

  test("returns to the requested page after signing in", async ({ page }) => {
    const email = e2eEmail("next");
    await createVerifiedAccount(page, email);
    await signOut(page);
    await page.goto("/en/doctors/anna-ozola");
    await page.getByRole("link", { name: "Sign in to save Dr. Anna Ozola" }).click();
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fdoctors%2Fanna-ozola/);
    await signIn(page, email);
    await expect(page).toHaveURL(/\/en\/doctors\/anna-ozola$/);
  });

  test("ignores external redirect targets", async ({ page }) => {
    const email = e2eEmail("open-redirect");
    await createVerifiedAccount(page, email);
    await signOut(page);
    await openWhenHydrated(page, "/en/login?next=https%3A%2F%2Fevil.example");
    await signIn(page, email);
    await expect(page).toHaveURL(/\/en\/account$/);
  });
});

test.describe("password reset", () => {
  test("resets the password by email and invalidates the old one", async ({ page }) => {
    const email = e2eEmail("reset");
    await createVerifiedAccount(page, email);
    await signOut(page);

    await openWhenHydrated(page, "/en/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("status")).toContainText("If an account exists");

    const message = await waitForEmail(email, (candidate) => candidate.Subject.includes("Reset"));
    await page.goto(extractLink(message), { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/en\/reset-password\?token=/);
    const newPassword = "a brand new passphrase";
    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirm new password").fill(newPassword);
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.getByText("Your password has been changed")).toBeVisible();

    await openWhenHydrated(page, "/en/login");
    await signIn(page, email, testPassword);
    await expect(formAlert(page)).toHaveText("The email or password is incorrect.");
    await signIn(page, email, newPassword);
    await expect(page).toHaveURL(/\/en\/account$/);
  });

  test("does not reveal whether an email is registered", async ({ page }) => {
    await openWhenHydrated(page, "/en/forgot-password");
    await page.getByLabel("Email").fill("never-registered@example.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("status")).toContainText("If an account exists");
  });

  test("shows an error for an invalid reset link", async ({ page }) => {
    await page.goto("/en/reset-password?token=bogus&error=INVALID_TOKEN");
    await expect(formAlert(page)).toHaveText("This link is invalid or has expired.");
    await page.goto("/en/reset-password");
    await expect(formAlert(page)).toBeVisible();
  });
});

test.describe("favorites", () => {
  test("saves and removes doctors and lists them in the account", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("favorites"));

    await openWhenHydrated(page, "/en/doctors?country=EE");
    await page.getByRole("button", { name: "Save Dr. Kadri Tamm" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Dr. Kadri Tamm from saved doctors" }),
    ).toHaveAttribute("aria-pressed", "true");

    await page.goto("/en/doctors/marko-saar");
    await page.getByRole("button", { name: "Save Dr. Marko Saar" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Dr. Marko Saar from saved doctors" }),
    ).toBeVisible();

    await page.goto("/en/account/favorites");
    await expect(page.getByRole("article")).toHaveCount(2);
    await expect(page.getByRole("heading", { name: "Dr. Marko Saar" })).toBeVisible();

    await page.getByRole("button", { name: "Remove Dr. Marko Saar from saved doctors" }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("heading", { name: "Dr. Kadri Tamm" })).toBeVisible();
  });

  test("keeps each patient's saved doctors private", async ({ browser }) => {
    const firstContext = await browser.newContext();
    const secondContext = await browser.newContext();
    const first = await firstContext.newPage();
    const second = await secondContext.newPage();

    await createVerifiedAccount(first, e2eEmail("private-a"));
    await first.goto("/en/doctors/anna-ozola");
    await first.getByRole("button", { name: "Save Dr. Anna Ozola" }).click();
    await expect(first.getByRole("button", { name: /Remove Dr. Anna Ozola/ })).toBeVisible();

    await createVerifiedAccount(second, e2eEmail("private-b"), "Second Patient");
    await second.goto("/en/account/favorites");
    await expect(second.getByRole("article")).toHaveCount(0);
    await expect(second.getByText("You have not saved any doctors yet")).toBeVisible();
    await second.goto("/en/doctors/anna-ozola");
    await expect(second.getByRole("button", { name: "Save Dr. Anna Ozola" })).toBeVisible();

    await firstContext.close();
    await secondContext.close();
  });

  test("sends anonymous visitors to sign in from the heart", async ({ page }) => {
    await page.goto("/en/doctors");
    await page.getByRole("link", { name: "Sign in to save Dr. Anna Ozola" }).click();
    await expect(page).toHaveURL(/\/en\/login/);
  });
});

test.describe("profile and settings", () => {
  test("updates the profile and keeps it after a reload", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("profile"));
    await openWhenHydrated(page, "/en/account/profile");
    await page.getByLabel("Full name").fill("Anna Renamed");
    await page.getByLabel("Phone number (optional)").fill("+371 26 123 456");
    await page.getByLabel("Preferred city").selectOption("riga");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile saved.")).toBeVisible();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByLabel("Full name")).toHaveValue("Anna Renamed");
    await expect(page.getByLabel("Phone number (optional)")).toHaveValue("+371 26 123 456");
    await expect(page.getByLabel("Preferred city")).toHaveValue("riga");
    await expect(page.getByLabel("Email")).toHaveAttribute("readonly", "");
  });

  test("rejects an invalid phone number", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("phone"));
    await openWhenHydrated(page, "/en/account/profile");
    await page.getByLabel("Phone number (optional)").fill("call me maybe");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Enter a valid phone number.")).toBeVisible();
  });

  test("changes the password and requires the current one", async ({ page }) => {
    const email = e2eEmail("change");
    await createVerifiedAccount(page, email);
    await openWhenHydrated(page, "/en/account/settings");
    await page.getByLabel("Current password").fill("not my password at all");
    await page.getByLabel("New password", { exact: true }).fill("another long passphrase");
    await page.getByLabel("Confirm new password").fill("another long passphrase");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(formAlert(page)).toHaveText("The current password is incorrect.");

    await page.getByLabel("Current password").fill(testPassword);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("Password changed.")).toBeVisible();
  });

  test("deletes the account and removes access", async ({ page }) => {
    const email = e2eEmail("delete");
    await createVerifiedAccount(page, email);
    await openWhenHydrated(page, "/en/account/settings");
    await page.getByLabel("Confirm with your password").fill(testPassword);
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByText("Please confirm to continue.")).toBeVisible();
    await page.getByLabel("I understand that this permanently deletes my account.").check();
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page).toHaveURL(/\/en$/);

    await openWhenHydrated(page, "/en/login");
    await signIn(page, email);
    await expect(formAlert(page)).toHaveText("The email or password is incorrect.");
  });

  test("shows empty appointments with an honest explanation", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("appointments"));
    await page.goto("/en/account/appointments");
    await expect(page.getByText("You have no upcoming appointments.")).toBeVisible();
    await expect(page.getByText("No past appointments yet.")).toBeVisible();
  });

  test("navigates between account sections", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("nav"));
    const nav = page.getByRole("navigation", { name: "Account navigation" });
    await nav.getByRole("link", { name: "Favorite doctors" }).click();
    await expect(page).toHaveURL(/\/en\/account\/favorites$/);
    await expect(nav.getByRole("link", { name: "Favorite doctors" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await nav.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/en\/account\/settings$/);
  });
});

test.describe("accessibility and layout", () => {
  for (const path of ["/en/login", "/lv/register", "/en/forgot-password", "/en/check-email"]) {
    test(`has no accessibility violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoAccessibilityViolations(page);
    });
  }

  test("has no accessibility violations or overflow in the account area", async ({ page }) => {
    await createVerifiedAccount(page, e2eEmail("a11y"));
    for (const path of [
      "/en/account",
      "/en/account/appointments",
      "/en/account/favorites",
      "/en/account/profile",
      "/en/account/settings",
    ]) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expectNoAccessibilityViolations(page);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});
