import { describe, expect, it } from "vitest";
import { describeRequestError } from "@/lib/error-log";

const context = { routePath: "/[locale]/account", routeType: "render" };

describe("request error log line", () => {
  it("records class, route and digest but never the message or query string", () => {
    const error = Object.assign(new TypeError("patient anna@example.com failed"), { digest: "d1" });
    const line = describeRequestError(
      error,
      { path: "/en/reset-password?token=secret", method: "GET" },
      context,
    );
    const parsed = JSON.parse(line) as Record<string, string>;
    expect(parsed["errorName"]).toBe("TypeError");
    expect(parsed["digest"]).toBe("d1");
    expect(parsed["path"]).toBe("/en/reset-password");
    expect(line).not.toContain("anna@example.com");
    expect(line).not.toContain("secret");
  });

  it("handles values that are not errors", () => {
    const parsed = JSON.parse(
      describeRequestError("boom", { path: "/x", method: "POST" }, context),
    ) as Record<string, string>;
    expect(parsed["errorName"]).toBe("NonError");
  });
});
