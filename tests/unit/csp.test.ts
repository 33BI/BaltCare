import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/csp";

const base = { nonce: "abc123", isDevelopment: false, allowsMapTiles: false };

describe("content security policy", () => {
  it("uses the nonce for scripts and forbids eval and inline scripts in production", () => {
    const policy = buildContentSecurityPolicy(base);
    expect(policy).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic';");
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  it("locks down framing, objects, forms and base URI", () => {
    const policy = buildContentSecurityPolicy(base);
    for (const directive of [
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "default-src 'self'",
    ]) {
      expect(policy).toContain(directive);
    }
  });

  it("allows eval and websockets only in development", () => {
    const policy = buildContentSecurityPolicy({ ...base, isDevelopment: true });
    expect(policy).toContain("'unsafe-eval'");
    expect(policy).toContain("ws:");
    expect(buildContentSecurityPolicy(base)).not.toContain("ws:");
  });

  it("opens https connections and images only when a map style is configured", () => {
    expect(buildContentSecurityPolicy(base)).not.toContain("https:");
    const withMap = buildContentSecurityPolicy({ ...base, allowsMapTiles: true });
    expect(withMap).toMatch(/connect-src[^;]*https:/);
    expect(withMap).toMatch(/img-src[^;]*https:/);
  });
});
