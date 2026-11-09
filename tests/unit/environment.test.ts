import { describe, expect, it } from "vitest";
import { parseEnvironment } from "@/lib/env";

const valid = {
  DATABASE_URL: "postgres://user:pass@localhost:5432/db",
  BETTER_AUTH_SECRET: "a-long-random-secret-with-more-than-32-characters",
  SMTP_URL: "smtp://127.0.0.1:1025",
  EMAIL_FROM: "BaltCare <no-reply@baltcare.example>",
};

describe("parseEnvironment", () => {
  it("accepts a valid configuration and applies defaults", () => {
    const environment = parseEnvironment(valid);

    expect(environment.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(environment.NODE_ENV).toBe("development");
    expect(environment.AUTH_RATE_LIMIT_ENABLED).toBe(true);
  });

  it("parses the rate limit switch as a boolean", () => {
    expect(
      parseEnvironment({ ...valid, AUTH_RATE_LIMIT_ENABLED: "false" }).AUTH_RATE_LIMIT_ENABLED,
    ).toBe(false);
  });

  it("reports missing fields by name without echoing values", () => {
    expect(() => parseEnvironment({})).toThrow(/DATABASE_URL.*BETTER_AUTH_SECRET/);
    expect(() => parseEnvironment({ ...valid, BETTER_AUTH_SECRET: "super-secret-short" })).toThrow(
      "Invalid environment configuration: BETTER_AUTH_SECRET",
    );
  });

  it("rejects a malformed database url", () => {
    expect(() => parseEnvironment({ ...valid, DATABASE_URL: "not a url" })).toThrow(
      "Invalid environment configuration",
    );
  });

  it("rejects the development secret in production", () => {
    expect(() =>
      parseEnvironment({
        ...valid,
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: "development-only-secret-replace-before-deploying",
      }),
    ).toThrow("BETTER_AUTH_SECRET");
  });
});
