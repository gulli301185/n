# syntax=docker/dockerfile:1

# Полный образ (не slim): в нём есть OpenSSL, нужный движку миграций Prisma,
# и не требуется apt-get — сборка воспроизводима. В итоговый образ он не попадает.
FROM node:24-bookworm AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# postinstall выполняет prisma generate (база данных не нужна)
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS builder
COPY . .
# Адрес сайта подставляется в код при сборке: сменили домен — нужна пересборка
ARG NEXT_PUBLIC_APP_URL
RUN test -n "$NEXT_PUBLIC_APP_URL" || { echo "Build arg NEXT_PUBLIC_APP_URL is required" >&2; exit 1; }
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL NEXT_OUTPUT=standalone
# База при сборке недоступна намеренно: адрес-заглушка, публичные страницы
# собираются без данных и обновляются из базы после запуска.
RUN npx prisma generate \
  && DATABASE_URL="postgresql://build:build@127.0.0.1:1/build" npm run build

# Одноразовый контейнер: миграции, начальные данные, создание администратора
FROM deps AS migrator
COPY tsconfig.json ./
COPY scripts ./scripts
COPY docker/scripts/migrate.mjs ./docker/scripts/migrate.mjs
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false
USER node
CMD ["node", "docker/scripts/migrate.mjs"]

# Рабочий сервер: только standalone-сборка, без исходников и инструментов
FROM node:24-bookworm-slim AS runner
WORKDIR /app
# KEEP_ALIVE_TIMEOUT больше, чем у Traefik (90 с), — иначе редкие ошибки 502
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    INTERNAL_APP_URL=http://127.0.0.1:3000 \
    KEEP_ALIVE_TIMEOUT=95000 \
    STORAGE_DIR=/data/storage
RUN mkdir -p /data/storage && chown node:node /data/storage
COPY --from=builder /app/public ./public
# .next доступна на запись: сервер обновляет в ней готовые страницы
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --start-interval=2s --retries=4 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
