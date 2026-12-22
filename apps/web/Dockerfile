FROM node:24-bookworm-slim AS base
WORKDIR /app/apps/web

FROM base AS deps
COPY apps/web/package.json ./
RUN npm install --no-audit --no-fund

FROM base AS builder
COPY --from=deps /app/apps/web/node_modules ./node_modules
COPY packages/shared /app/packages/shared
COPY apps/web ./
RUN node -v && npm run build

FROM base AS runner
WORKDIR /app/apps/web
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid 1001 webuser

COPY --from=builder --chown=webuser:nodejs /app/apps/web/.output ./.output
COPY --from=builder --chown=webuser:nodejs /app/apps/web/drizzle ./drizzle
COPY --from=builder --chown=webuser:nodejs /app/apps/web/scripts ./scripts
COPY --from=builder --chown=webuser:nodejs /app/apps/web/package.json ./package.json

USER webuser
EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
