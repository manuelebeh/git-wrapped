# Production image (ADR-0012). The node version matches .node-version.
FROM node:24.23.0-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54 AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# package.json without the fields that do not affect the install. The next stage copies the
# result by content, so editing a script or the version does not reinstall the dependencies.
FROM base AS manifest
COPY package.json ./
RUN node -e "const { scripts, version, ...rest } = require('./package.json'); fs.writeFileSync('/package.json', JSON.stringify(rest))"

FROM base AS build
# Git does not keep an empty public/ folder: create it so the copy below always works.
RUN corepack enable && mkdir -p public
COPY --from=manifest /package.json ./
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
# The store mount only helps where the builder persists (not on GitHub runners): after a
# dependency change, pnpm downloads only what is new.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --ignore-scripts --store-dir /pnpm/store
# Only what .dockerignore lets through: the files `next build` reads.
COPY . .
# The landing page, robots.txt and the sitemap are prerendered with absolute URLs, so the
# public origin is needed at build time. It is not a secret.
ARG SITE_URL
ENV SITE_URL=$SITE_URL
RUN pnpm build

FROM base AS run
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
# next/image writes its optimized avatars here.
RUN mkdir -p .next/cache && chown node:node .next/cache
# From the least to the most often changed. --link keeps each layer independent of the ones
# before it, so a deploy only pushes and pulls the layers whose files changed.
COPY --link --from=build /app/.next/standalone/node_modules ./node_modules
COPY --link --from=build /app/public ./public
COPY --link --from=build /app/.next/static ./.next/static
COPY --link --from=build --exclude=node_modules /app/.next/standalone ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
