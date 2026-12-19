// HTTP security headers of every response (#50), set in next.config.ts.
//
// The Content-Security-Policy has no nonce: a nonce makes every page render at request time,
// which would turn off the static landing and the prerendered shells of Cache Components
// (node_modules/next/dist/docs/app/guides/content-security-policy.md). So <script> tags keep
// 'unsafe-inline', needed by Next's inline bootstrap and streamed page data. Subresource
// Integrity (experimental.sri) does not help: it only covers the external script files, and
// without 'unsafe-inline' the inline scripts are blocked and the page never hydrates (#58).
// The risk stays low: the only third-party script is Cloudflare's Web Analytics beacon
// (ADR-0015), GitHub data is only rendered as text by React, and inline event handlers are
// blocked (script-src-attr 'none').

export interface Header {
  key: string;
  value: string;
}

/** The policy, one directive per entry. */
export function contentSecurityPolicy(dev: boolean): string[] {
  return [
    "default-src 'self'",
    // 'unsafe-eval' only in development, for React's debugging and fast refresh.
    // Cloudflare injects its Web Analytics beacon at the edge (ADR-0015). Its data goes to
    // /cdn-cgi/rum on our own domain, so connect-src 'self' already covers it.
    `script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com${dev ? " 'unsafe-eval'" : ""}`,
    // No inline event handlers (onerror=, onclick=…), the usual way an injected tag runs code.
    // React never renders them, so this holds even though <script> tags stay inline.
    "script-src-attr 'none'",
    // Motion and next/font set inline styles.
    "style-src 'self' 'unsafe-inline'",
    // Avatars come through next/image (same origin); the share card is a same-origin PNG.
    "img-src 'self' data: blob: https://avatars.githubusercontent.com",
    "font-src 'self'",
    // The share panel fetches the card from the same origin.
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // Not in development: the dev server is plain http on localhost.
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ];
}

export function securityHeaders(dev: boolean): Header[] {
  return [
    {
      key: "Content-Security-Policy",
      value: contentSecurityPolicy(dev).join("; "),
    },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Older browsers that ignore frame-ancestors.
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    },
    // HTTPS only, for two years. No includeSubDomains: it would bind every other subdomain
    // of the future domain (#47). Browsers ignore it on plain http (local `next start`).
    ...(dev
      ? []
      : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
  ];
}
