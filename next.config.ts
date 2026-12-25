import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  // A self-contained server for the Docker image (ADR-0012).
  output: "standalone",
  poweredByHeader: false,
  // The share card reads its fonts and persona pictures from disk at request time: name them,
  // so the standalone image (ADR-0012) always ships them.
  outputFileTracingIncludes: {
    "/api/og/**": [
      "./src/components/card/fonts/*",
      "./src/components/card/persona/*.png",
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(process.env.NODE_ENV === "development"),
      },
    ];
  },
  images: {
    // GitHub avatars (the URL carries ?u=…&v=4, so the query string is allowed).
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
export default withNextIntl(nextConfig);
