import { describe, expect, it } from "vitest";
import { adminSessionMaxAgeMs, isAdminSessionExpired } from "@/server/auth/session-policy";

describe("administrator session lifetime", () => {
  const now = new Date("2030-01-10T12:00:00Z");

  it("accepts a session younger than the limit", () => {
    expect(isAdminSessionExpired(new Date(now.getTime() - adminSessionMaxAgeMs + 1000), now)).toBe(
      false,
    );
  });

  it("rejects a session older than the limit", () => {
    expect(isAdminSessionExpired(new Date(now.getTime() - adminSessionMaxAgeMs - 1000), now)).toBe(
      true,
    );
  });
});
