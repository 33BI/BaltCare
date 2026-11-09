import { expect, type Page } from "@playwright/test";
import { extractLink, waitForEmail } from "../support/mailpit";

export const testPassword = "correct horse battery staple";

export function e2eEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export async function openWhenHydrated(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: "networkidle" });
}

export async function createVerifiedAccount(
  page: Page,
  email: string,
  name = "Anna Krišjāne",
): Promise<void> {
  await openWhenHydrated(page, "/en/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Country of residence").selectOption("LV");
  await page.getByLabel("Password", { exact: true }).fill(testPassword);
  await page.getByLabel("Confirm password").fill(testPassword);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/en\/check-email/);

  const message = await waitForEmail(email, (candidate) => candidate.Subject.includes("Confirm"));
  await page.goto(extractLink(message));
  await expect(page).toHaveURL(/\/en\/account$/);
}

export async function signIn(page: Page, email: string, password = testPassword): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
}
