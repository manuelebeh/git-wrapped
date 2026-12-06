// The site's own origin, for the absolute URLs of link previews (og:image, og:url).

type Env = Record<string, string | undefined>;

/**
 * `SITE_URL` when set (the production domain), else the address Vercel gives the deployment
 * (the production one, or the preview's own), else the local dev server.
 */
export function siteUrl(env: Env = process.env): string {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, "");
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return `http://localhost:${env.PORT ?? 3000}`;
}
