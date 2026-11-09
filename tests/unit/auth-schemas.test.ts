import { describe, expect, it } from "vitest";
import {
  createChangePasswordSchema,
  createDeleteAccountSchema,
  createLoginSchema,
  createProfileSchema,
  createRegisterSchema,
  createResetPasswordSchema,
  type ValidationKey,
} from "@/features/auth/schemas";
import { defaultAuthenticatedPath, safeRedirectPath } from "@/features/auth/safe-redirect";
import { toAuthErrorKey } from "@/features/auth/auth-errors";

const t = (key: ValidationKey): string => `msg:${key}`;

const validRegistration = {
  name: "Anna Krišjāne",
  email: "anna@example.com",
  password: "correct horse battery",
  confirmPassword: "correct horse battery",
  country: "LV",
};

function issuesOf(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe("registration schema", () => {
  const schema = createRegisterSchema(t);

  it("accepts valid input and trims the name and email", () => {
    const result = schema.safeParse({
      ...validRegistration,
      name: "  Anna Krišjāne ",
      email: " anna@example.com ",
    });
    expect(result.success).toBe(true);
    expect(result.data?.name).toBe("Anna Krišjāne");
    expect(result.data?.email).toBe("anna@example.com");
  });

  it("rejects short passwords, mismatches, bad emails and unsupported countries", () => {
    expect(
      issuesOf(
        schema.safeParse({ ...validRegistration, password: "short", confirmPassword: "short" }),
      ),
    ).toContain("msg:passwordMin");
    expect(
      issuesOf(schema.safeParse({ ...validRegistration, confirmPassword: "different password" })),
    ).toContain("msg:passwordMismatch");
    expect(issuesOf(schema.safeParse({ ...validRegistration, email: "not-an-email" }))).toContain(
      "msg:emailInvalid",
    );
    expect(issuesOf(schema.safeParse({ ...validRegistration, country: "FI" }))).toContain(
      "msg:countryRequired",
    );
  });

  it("rejects over-long passwords", () => {
    const long = "a".repeat(129);
    expect(
      issuesOf(schema.safeParse({ ...validRegistration, password: long, confirmPassword: long })),
    ).toContain("msg:passwordMax");
  });
});

describe("login, reset and change password schemas", () => {
  it("requires an email and a password to sign in", () => {
    const schema = createLoginSchema(t);
    expect(schema.safeParse({ email: "a@example.com", password: "x" }).success).toBe(true);
    expect(issuesOf(schema.safeParse({ email: "a@example.com", password: "" }))).toContain(
      "msg:required",
    );
  });

  it("requires matching strong passwords to reset", () => {
    const schema = createResetPasswordSchema(t);
    expect(
      schema.safeParse({ password: "long enough pass", confirmPassword: "long enough pass" })
        .success,
    ).toBe(true);
    expect(
      schema.safeParse({ password: "long enough pass", confirmPassword: "nope" }).success,
    ).toBe(false);
  });

  it("validates a password change", () => {
    const schema = createChangePasswordSchema(t);
    expect(
      schema.safeParse({
        currentPassword: "old",
        newPassword: "long enough pass",
        confirmPassword: "long enough pass",
      }).success,
    ).toBe(true);
    expect(
      issuesOf(
        schema.safeParse({
          currentPassword: "",
          newPassword: "long enough pass",
          confirmPassword: "long enough pass",
        }),
      ),
    ).toContain("msg:required");
  });

  it("requires explicit confirmation to delete an account", () => {
    const schema = createDeleteAccountSchema(t);
    expect(schema.safeParse({ password: "pw", confirmation: true }).success).toBe(true);
    expect(schema.safeParse({ password: "pw", confirmation: false }).success).toBe(false);
  });
});

describe("profile schema", () => {
  const schema = createProfileSchema(t);
  const valid = {
    name: "Anna",
    phone: "",
    preferredLanguage: "lv",
    country: "",
    preferredCity: "",
  };

  it("accepts optional fields left empty", () => {
    expect(schema.safeParse(valid).success).toBe(true);
    expect(
      schema.safeParse({ ...valid, phone: "+371 26 123 456", country: "LV", preferredCity: "riga" })
        .success,
    ).toBe(true);
  });

  it("rejects malformed phones, languages, countries and city slugs", () => {
    expect(issuesOf(schema.safeParse({ ...valid, phone: "call me" }))).toContain(
      "msg:phoneInvalid",
    );
    expect(schema.safeParse({ ...valid, preferredLanguage: "ru" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, country: "FI" }).success).toBe(false);
    expect(schema.safeParse({ ...valid, preferredCity: "Riga; drop table" }).success).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("keeps same-site relative paths", () => {
    expect(safeRedirectPath("/doctors/anna-ozola")).toBe("/doctors/anna-ozola");
    expect(safeRedirectPath("/doctors?country=LV&page=2")).toBe("/doctors?country=LV&page=2");
  });

  it("falls back for external, protocol-relative and malformed targets", () => {
    for (const candidate of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "evil",
      "/a b",
      "/<script>",
      "",
      null,
      undefined,
      `/${"a".repeat(400)}`,
    ]) {
      expect(safeRedirectPath(candidate)).toBe(defaultAuthenticatedPath);
    }
  });
});

describe("toAuthErrorKey", () => {
  it("maps known codes and rate limiting", () => {
    expect(toAuthErrorKey({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      "invalidCredentials",
    );
    expect(toAuthErrorKey({ status: 403, code: "EMAIL_NOT_VERIFIED" })).toBe("emailNotVerified");
    expect(toAuthErrorKey({ status: 403, code: "ACCOUNT_SUSPENDED" })).toBe("accountSuspended");
    expect(toAuthErrorKey({ status: 429 })).toBe("tooManyRequests");
    expect(toAuthErrorKey({ status: 500, code: "SOMETHING_ELSE" })).toBe("generic");
  });
});
