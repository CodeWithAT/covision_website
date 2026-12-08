FROM node:24-bookworm-slim AS base
WORKDIR /app

FROM base AS deps
COPY apps/cms/package.json ./
RUN npm install --no-audit --no-fund

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY apps/cms ./
ENV NEXT_TELEMETRY_DISABLED=1
RUN node -v && npm run generate:importmap && npx next build && npm run typecheck

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/src/migrations ./src/migrations

USER nextjs
EXPOSE 3001

CMD ["node", "server.js"]
