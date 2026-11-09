import { describe, expect, it } from "vitest";
import { parseEnvironment } from "@/lib/env";

describe("parseEnvironment", () => {
  it("accepts a valid configuration and applies defaults", () => {
    const environment = parseEnvironment({
      DATABASE_URL: "postgres://user:pass@localhost:5432/db",
    });

    expect(environment.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(environment.NODE_ENV).toBe("development");
  });

  it("rejects a missing database url without echoing values", () => {
    expect(() => parseEnvironment({})).toThrow("Invalid environment configuration: DATABASE_URL");
  });

  it("rejects a malformed database url", () => {
    expect(() => parseEnvironment({ DATABASE_URL: "not a url" })).toThrow(
      "Invalid environment configuration",
    );
  });
});
