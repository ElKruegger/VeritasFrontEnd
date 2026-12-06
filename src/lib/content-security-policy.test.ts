import { describe, expect, it } from "vitest";

import { contentSecurityPolicy } from "./content-security-policy";

function directives(policy: string): Record<string, string[]> {
  return Object.fromEntries(
    policy.split("; ").map((part) => {
      const [name, ...sources] = part.split(" ");
      return [name, sources];
    }),
  );
}

describe("contentSecurityPolicy", () => {
  const prod = directives(contentSecurityPolicy({ isDev: false }));
  const dev = directives(contentSecurityPolicy({ isDev: true }));

  it("only loads from this site, plus the product photo hosts", () => {
    expect(prod["default-src"]).toEqual(["'self'"]);
    expect(prod["connect-src"]).toEqual(["'self'"]);
    expect(prod["font-src"]).toEqual(["'self'"]);
    expect(prod["img-src"]).toEqual([
      "'self'",
      "data:",
      "blob:",
      "https://*.supabase.co",
      "https://placehold.co",
    ]);
  });

  it("never allows scripts from another site, nor eval in production", () => {
    expect(prod["script-src"]).toEqual(["'self'", "'unsafe-inline'"]);
    expect(dev["script-src"]).toContain("'unsafe-eval'");
  });

  it("blocks plugins, base hijacking, foreign forms and framing", () => {
    expect(prod["object-src"]).toEqual(["'none'"]);
    expect(prod["base-uri"]).toEqual(["'self'"]);
    expect(prod["form-action"]).toEqual(["'self'"]);
    expect(prod["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("upgrades to https in production only", () => {
    expect(prod).toHaveProperty("upgrade-insecure-requests");
    expect(dev).not.toHaveProperty("upgrade-insecure-requests");
  });
});
