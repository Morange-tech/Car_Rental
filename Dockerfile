# ── Production image: multi-stage, non-root, standalone ─────────────────
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev=false

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# pg_dump is required by the worker's scheduled backups (docs/BACKUP.md) —
# the only extra package in the image, and it runs as non-root.
RUN apk add --no-cache postgresql-client \
 && addgroup -S aurelia && adduser -S aurelia -G aurelia
COPY --from=builder --chown=aurelia:aurelia /app/.next/standalone ./
COPY --from=builder --chown=aurelia:aurelia /app/.next/static ./.next/static
COPY --from=builder --chown=aurelia:aurelia /app/public ./public
USER aurelia
EXPOSE 3000
CMD ["node", "server.js"]
