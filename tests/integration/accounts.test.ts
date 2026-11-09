import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  toggleFavorite,
  listFavoriteSlugs,
  saveProfile,
} from "@/features/patients/patient-service";
import { findPreferredCitySlug } from "@/features/patients/patient-repository";
import { getAuth } from "@/server/auth/auth";
import { getDatabase, getPool } from "@/server/db/client";
import { favorites, patientProfiles, rateLimit, user } from "@/server/db/schema";
import { seedProviders } from "@/server/db/seeds/seed-providers";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";
import { extractLink, uniqueEmail, waitForEmail } from "../support/mailpit";

const password = "correct horse battery staple";
const createdEmails: string[] = [];

async function register(prefix: string, preferredLanguage = "en") {
  const email = uniqueEmail(prefix);
  createdEmails.push(email);
  await getAuth().api.signUpEmail({
    body: { name: "Test Patient", email, password, preferredLanguage, country: "LV" },
  });
  const [created] = await getDatabase().select().from(user).where(eq(user.email, email));
  if (!created) {
    throw new Error("User was not created");
  }
  return { email, id: created.id };
}

async function verify(id: string): Promise<void> {
  await getDatabase().update(user).set({ emailVerified: true }).where(eq(user.id, id));
}

async function signInError(email: string, attemptedPassword = password) {
  try {
    await getAuth().api.signInEmail({ body: { email, password: attemptedPassword } });
    return null;
  } catch (error) {
    return error instanceof Error && "body" in error
      ? (error.body as { code?: string })
      : { code: "UNKNOWN" };
  }
}

beforeAll(async () => {
  await seedReferenceData(getDatabase());
  await seedProviders(getDatabase());
});

afterAll(async () => {
  if (createdEmails.length > 0) {
    await getDatabase().delete(user).where(inArray(user.email, createdEmails));
  }
  await getPool().end();
});

describe("registration and verification", () => {
  it("creates a patient with a profile and the safe defaults", async () => {
    const { id } = await register("register");
    const [created] = await getDatabase().select().from(user).where(eq(user.id, id));
    const profiles = await getDatabase()
      .select()
      .from(patientProfiles)
      .where(eq(patientProfiles.userId, id));

    expect(created).toMatchObject({
      role: "patient",
      status: "active",
      emailVerified: false,
      country: "LV",
    });
    expect(profiles).toHaveLength(1);
  });

  it("does not let callers choose their own role or status", async () => {
    const email = uniqueEmail("escalate");
    createdEmails.push(email);
    await getAuth().handler(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200) + 10}`,
        },
        body: JSON.stringify({ name: "Sneaky", email, password, role: "platform_admin" }),
      }),
    );
    const [created] = await getDatabase().select().from(user).where(eq(user.email, email));
    expect(created?.role ?? "patient").toBe("patient");
  });

  it("blocks sign in until the email is verified, then allows it", async () => {
    const { email, id } = await register("verify");
    expect(await signInError(email)).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });

    await verify(id);
    expect(await signInError(email)).toBeNull();
  });

  it("issues an HttpOnly, SameSite session cookie", async () => {
    const { email, id } = await register("cookie");
    await verify(id);
    const response = await getAuth().handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": `192.0.2.${Math.floor(Math.random() * 200) + 10}`,
        },
        body: JSON.stringify({ email, password }),
      }),
    );
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(200);
    expect(cookie).toMatch(/session_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("rejects a wrong password with a generic error", async () => {
    const { email, id } = await register("wrongpw");
    await verify(id);
    expect(await signInError(email, "not the password at all")).toMatchObject({
      code: "INVALID_EMAIL_OR_PASSWORD",
    });
  });

  it("rejects passwords shorter than ten characters", async () => {
    const email = uniqueEmail("shortpw");
    createdEmails.push(email);
    await expect(
      getAuth().api.signUpEmail({ body: { name: "Short", email, password: "short123" } }),
    ).rejects.toThrow();
  });

  it("sends a localized verification email containing a link", async () => {
    const { email } = await register("mail", "lv");
    const message = await waitForEmail(email, (candidate) =>
      candidate.Subject.includes("BaltCare"),
    );

    expect(message.Subject).toBe("Apstipriniet savu BaltCare e-pasta adresi");
    expect(extractLink(message)).toContain("/api/auth/verify-email");
    expect(message.Text).toContain("Sveiki, Test Patient!");
  });

  it("sends a password reset email and accepts the token once", async () => {
    const { email, id } = await register("reset");
    await verify(id);
    await getAuth().api.requestPasswordReset({
      body: { email, redirectTo: "/en/reset-password" },
    });
    const message = await waitForEmail(email, (candidate) => candidate.Subject.includes("Reset"));
    const link = new URL(extractLink(message));
    const token = link.pathname.split("/").pop();
    expect(token).toBeTruthy();

    const newPassword = "an entirely new password";
    await getAuth().api.resetPassword({ body: { newPassword, token: token ?? "" } });
    expect(await signInError(email, password)).toMatchObject({ code: "INVALID_EMAIL_OR_PASSWORD" });
    expect(await signInError(email, newPassword)).toBeNull();
    await expect(
      getAuth().api.resetPassword({
        body: { newPassword: "yet another password", token: token ?? "" },
      }),
    ).rejects.toThrow();
  });
});

describe("account status", () => {
  it("prevents suspended accounts from signing in", async () => {
    const { email, id } = await register("suspended");
    await verify(id);
    await getDatabase().update(user).set({ status: "suspended" }).where(eq(user.id, id));

    expect(await signInError(email)).toMatchObject({ code: "ACCOUNT_SUSPENDED" });
  });
});

describe("rate limiting", () => {
  it("answers 429 after repeated sign-in attempts from one address", async () => {
    const address = `203.0.113.${Math.floor(Math.random() * 200) + 10}`;
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await getAuth().handler(
        new Request("http://localhost:3000/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: "http://localhost:3000",
            "x-forwarded-for": address,
          },
          body: JSON.stringify({ email: "nobody@example.com", password: "irrelevant password" }),
        }),
      );
      statuses.push(response.status);
    }

    expect(statuses).toContain(429);
    expect(statuses.slice(0, 3).every((status) => status !== 429)).toBe(true);
    await getDatabase().delete(rateLimit);
  });
});

describe("favorites and tenant isolation", () => {
  it("saves and removes a favorite and never leaks it to another patient", async () => {
    const first = await register("fav-a");
    const second = await register("fav-b");

    expect(await toggleFavorite(first.id, "anna-ozola")).toEqual({ status: "saved" });
    expect([...(await listFavoriteSlugs(first.id))]).toEqual(["anna-ozola"]);
    expect([...(await listFavoriteSlugs(second.id))]).toEqual([]);

    expect(await toggleFavorite(second.id, "anna-ozola")).toEqual({ status: "saved" });
    expect(await toggleFavorite(first.id, "anna-ozola")).toEqual({ status: "removed" });
    expect([...(await listFavoriteSlugs(first.id))]).toEqual([]);
    expect([...(await listFavoriteSlugs(second.id))]).toEqual(["anna-ozola"]);
  });

  it("rejects unknown doctors", async () => {
    const { id } = await register("fav-unknown");
    expect(await toggleFavorite(id, "nobody")).toEqual({ status: "not_found" });
  });

  it("removes a patient's data when the account is deleted", async () => {
    const { id } = await register("fav-delete");
    await toggleFavorite(id, "marko-saar");
    await getDatabase().delete(user).where(eq(user.id, id));

    const remaining = await getDatabase()
      .select()
      .from(favorites)
      .innerJoin(patientProfiles, eq(patientProfiles.id, favorites.patientId))
      .where(eq(patientProfiles.userId, id));
    expect(remaining).toHaveLength(0);
  });
});

describe("profile updates", () => {
  it("persists changes to the user and the preferred city", async () => {
    const { id } = await register("profile");
    const saved = await saveProfile(id, {
      name: "Renamed Patient",
      phone: "+371 26 123 456",
      preferredLanguage: "lv",
      country: "LV",
      preferredCity: "riga",
    });
    const [updated] = await getDatabase().select().from(user).where(eq(user.id, id));

    expect(saved).toBe(true);
    expect(updated).toMatchObject({
      name: "Renamed Patient",
      phone: "+371 26 123 456",
      preferredLanguage: "lv",
    });
    expect(await findPreferredCitySlug(id)).toBe("riga");
  });

  it("rejects an unknown city without changing anything", async () => {
    const { id } = await register("profile-bad");
    const saved = await saveProfile(id, {
      name: "Should Not Apply",
      phone: "",
      preferredLanguage: "en",
      country: "",
      preferredCity: "atlantis",
    });
    const [unchanged] = await getDatabase().select().from(user).where(eq(user.id, id));

    expect(saved).toBe(false);
    expect(unchanged?.name).toBe("Test Patient");
  });
});
