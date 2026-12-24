# Nasip

Исламская платформа знакомств для создания семьи: анкеты, симпатии, переписка, видеозвонки, участие вали, кошелёк и панель модерации. Языки — русский и кыргызский.

Next.js 16 · TypeScript · Prisma 7 · PostgreSQL · LiveKit · PWA

## Разработка

Нужны Node.js 24 (или 22.12+) и PostgreSQL 15+.

```bash
cp .env.example .env
```

Заполните в `.env` значения `DATABASE_URL` и `AUTH_SECRET`, затем:

```bash
npm ci
```

```bash
npm run db:deploy && npm run db:seed
```

```bash
npm run dev
```

Проверки: `npm run lint`, `npm run typecheck`, `npm run build`.

## Production

Развёртывание — Docker Compose в Dokploy:

1. **Create Service → Compose**, подключите репозиторий, путь `./docker-compose.yml`.
2. Environment: `NEXT_PUBLIC_APP_URL`, `AUTH_SECRET`, `POSTGRES_PASSWORD` и `SMTP_*`.
3. Domains: сервис `nasip-app`, порт `3000`, HTTPS.
4. **Deploy**.
5. Проверьте `https://домен/api/health?ready=1` и создайте администратора.

Подробно: [docs/DOKPLOY_DEPLOYMENT.md](docs/DOKPLOY_DEPLOYMENT.md).

Без Dokploy, на своём компьютере: заполните раздел Docker в `.env` и выполните `make up`. Все команды — `make help`.

## Документация

- [Развёртывание в Dokploy](docs/DOKPLOY_DEPLOYMENT.md) · [Подготовка сервера и LiveKit](docs/SERVER_SETUP.md) · [Переменные](docs/ENVIRONMENT_VARIABLES.md)
- [Резервные копии](docs/DATABASE_BACKUP.md) · [Откат](docs/ROLLBACK.md) · [Неполадки](docs/TROUBLESHOOTING.md)
- [Чек-лист запуска](docs/PRODUCTION_CHECKLIST.md) · [План](docs/PRODUCTION_ROADMAP.md) · [Аудит](docs/DEPLOYMENT_AUDIT.md)
