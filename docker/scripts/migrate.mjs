/**
 * Подготовка базы перед запуском сайта (сервис nasip-migrate):
 *  1. ждём готовности PostgreSQL;
 *  2. prisma migrate deploy — только новые миграции, без сброса данных;
 *  3. начальные данные (роли, справочники, настройки) — если база ещё не заполнена.
 * Любая ошибка — ненулевой код выхода: новая версия сайта не запустится.
 */
import { spawnSync } from "node:child_process";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) fail("DATABASE_URL is not set");
const WAIT_MS = Number(process.env.DB_WAIT_SECONDS || 90) * 1000;
// Неверный пароль или имя базы ожиданием не исправить
const FATAL = new Set(["28P01", "28000", "3D000"]);

function fail(message) {
  console.error(`[migrate] ${message}`);
  process.exit(1);
}

async function query(sql) {
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    return await client.query(sql);
  } finally {
    await client.end().catch(() => {});
  }
}

async function waitForDatabase() {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    try {
      await query("SELECT 1");
      return;
    } catch (error) {
      const reason = error.code || error.message;
      if (FATAL.has(error.code)) fail(`database rejected the connection (${reason}): check POSTGRES_* / DOCKER_DATABASE_URL`);
      if (Date.now() > deadline) fail(`database is not reachable (${reason})`);
      console.log(`[migrate] waiting for database (${reason})`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

function run(...args) {
  const { status } = spawnSync("npx", ["--no-install", ...args], { stdio: "inherit" });
  if (status !== 0) fail(`"${args.join(" ")}" failed`);
}

await waitForDatabase();
run("prisma", "migrate", "deploy");

// Страницы сайта (content_pages) prisma/seed.ts создаёт последними: они есть — значит seed дошёл до конца.
// На заполненной базе seed не повторяем, чтобы не вернуть то, что удалил администратор.
const { rows } = await query("SELECT EXISTS (SELECT 1 FROM content_pages WHERE slug = 'offer') AS done");
if (rows[0].done && process.env.FORCE_SEED !== "1") console.log("[migrate] reference data present, seed skipped");
else run("tsx", "prisma/seed.ts");
console.log("[migrate] done");
