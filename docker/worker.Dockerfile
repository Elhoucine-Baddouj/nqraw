# Multi-stage build — même logique que api.Dockerfile, processus séparé (ADR-0008)
FROM node:22-slim AS base
RUN corepack enable
WORKDIR /repo

FROM base AS deps
COPY pnpm-workspace.yaml package.json .npmrc ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/worker/package.json apps/worker/package.json
RUN pnpm install --frozen-lockfile --filter @bac/worker...

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/worker apps/worker
RUN pnpm --filter @bac/shared run build
RUN pnpm --filter @bac/worker run build

FROM node:22-slim AS runtime
RUN addgroup --system app && adduser --system --ingroup app app
WORKDIR /app
COPY --from=build /repo/apps/worker/dist ./dist
COPY --from=build /repo/apps/worker/node_modules ./node_modules
COPY --from=build /repo/packages/shared/dist ../packages/shared/dist
USER app
ENV NODE_ENV=production
CMD ["node", "dist/main.js"]
