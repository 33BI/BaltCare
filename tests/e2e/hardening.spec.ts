import { expect, test, type Page } from "@playwright/test";
import { ageSessions, grantPlatformAdminByEmail } from "../support/fixtures";
import { createVerifiedAccount, e2eEmail } from "./helpers";

async function trackViolations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: string[] = [];
    Object.defineProperty(window, "__cspViolations", { value: store });
    document.addEventListener("securitypolicyviolation", (event) => {
      store.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
}

async function violations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations);
}

test.describe("content security policy", () => {
  test("sends a nonce-based policy that changes on every request", async ({ request }) => {
    const first = (await request.get("/en")).headers()["content-security-policy"] ?? "";
    const second = (await request.get("/en")).headers()["content-security-policy"] ?? "";
    expect(first).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(first).toContain("frame-ancestors 'none'");
    expect(first).not.toContain("unsafe-eval");
    expect(first).not.toBe(second);
  });

  test("puts the nonce on the scripts the page runs", async ({ request }) => {
    const response = await request.get("/en/doctors");
    const policy = response.headers()["content-security-policy"] ?? "";
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1] ?? "";
    const html = await response.text();
    expect(nonce).not.toBe("");
    expect(html).toContain(`nonce="${nonce}"`);
  });

  for (const path of [
    "/en",
    "/lv/doctors",
    "/lt/doctors/ruta-kazlauskaite",
    "/et/clinics/demo-clinic-tallinn",
    "/en/login",
    "/en/register",
  ]) {
    test(`runs ${path} without policy violations and hydrates`, async ({ page }) => {
      await trackViolations(page);
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.locator("main")).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });
  }

  test("keeps the map working under the policy", async ({ page }) => {
    await trackViolations(page);
    await page.route("https://maps.example.test/**", (route) =>
      route.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
    );
    await page.goto("/en/clinics/demo-clinic-riga", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Show map" }).click();
    await expect(
      page
        .getByRole("region", { name: "Map of clinic locations" })
        .or(page.getByText("The map could not be loaded.", { exact: false })),
    ).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
});

test.describe("administrator session lifetime", () => {
  test("signs an administrator out after twelve hours", async ({ page }) => {
    const email = e2eEmail("admin-session");
    await createVerifiedAccount(page, email);
    await grantPlatformAdminByEmail(email, true);
    await page.goto("/en/continue");
    await expect(page).toHaveURL(/\/en\/admin$/);

    await ageSessions(email, 13);
    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/login\?next=/);
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  });

  test("keeps a recent administrator session", async ({ page }) => {
    const email = e2eEmail("admin-session-fresh");
    await createVerifiedAccount(page, email);
    await grantPlatformAdminByEmail(email, true);
    await ageSessions(email, 11);
    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/admin$/);
  });
});
