import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Crawlers may read the whole site: Wrapped pages opt out of search results with a
// noindex meta tag (their link previews still work), and the share cards stay readable for
// link preview bots that honour robots.txt.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    host: siteUrl(),
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
