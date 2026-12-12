# Production image (ADR-0012). The node version matches .node-version.
FROM node:24.23.0-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile --ignore-scripts
COPY . .
# Git does not keep an empty public/ folder: create it so the copy below always works.
RUN mkdir -p public
# The landing page, robots.txt and the sitemap are prerendered with absolute URLs, so the
# public origin is needed at build time. It is not a secret.
ARG SITE_URL
ENV SITE_URL=$SITE_URL
RUN pnpm build

FROM base AS run
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# next/image writes its optimized avatars here.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
