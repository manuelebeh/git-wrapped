import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./headers";

const header = (dev: boolean, key: string) =>
  securityHeaders(dev).find((entry) => entry.key === key)?.value;

describe("securityHeaders", () => {
  it("forbids framing, plugins and foreign scripts", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain(
      "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
    );
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp.join(" ")).not.toMatch(/\*/);
    expect(header(false, "X-Frame-Options")).toBe("DENY");
  });

  it("allows no script host other than Cloudflare's analytics beacon", () => {
    const script = contentSecurityPolicy(false).find((entry) =>
      entry.startsWith("script-src "),
    );
    const hosts = (script ?? "").match(/https?:\/\/[^\s;]+/g);
    expect(hosts).toEqual(["https://static.cloudflareinsights.com"]);
    expect(contentSecurityPolicy(false)).toContain("connect-src 'self'");
  });

  it("allows eval only in development", () => {
    expect(header(true, "Content-Security-Policy")).toContain("'unsafe-eval'");
    expect(header(false, "Content-Security-Policy")).not.toContain(
      "'unsafe-eval'",
    );
  });

  it("forces HTTPS in production only", () => {
    expect(header(false, "Strict-Transport-Security")).toBe("max-age=63072000");
    expect(header(false, "Content-Security-Policy")).toContain(
      "upgrade-insecure-requests",
    );
    expect(header(true, "Strict-Transport-Security")).toBeUndefined();
    expect(header(true, "Content-Security-Policy")).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("sets the other headers", () => {
    expect(header(false, "X-Content-Type-Options")).toBe("nosniff");
    expect(header(false, "Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(header(false, "Permissions-Policy")).toContain("camera=()");
  });
});
