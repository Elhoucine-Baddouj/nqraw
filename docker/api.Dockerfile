# Multi-stage build — voir INFRASTRUCTURE_AND_DEPLOYMENT.md §3
FROM node:22-slim AS base
RUN corepack enable
WORKDIR /repo

FROM base AS deps
COPY pnpm-workspace.yaml package.json .npmrc ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
RUN pnpm install --frozen-lockfile --filter @bac/api...

FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @bac/shared run build
RUN pnpm --filter @bac/api run build

FROM node:22-slim AS runtime
RUN addgroup --system app && adduser --system --ingroup app app
WORKDIR /app
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/node_modules ./node_modules
COPY --from=build /repo/apps/api/drizzle ./drizzle
COPY --from=build /repo/packages/shared/dist ../packages/shared/dist
USER app
ENV NODE_ENV=production
EXPOSE 4000
CMD ["node", "dist/main.js"]
