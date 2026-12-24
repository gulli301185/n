/**
 * Telegram для кода входа администратора: `npm run admin:telegram`.
 * Без этих двух настроек в админку войти нельзя, а задать их в самой админке — уже нужно войти.
 * Бот создаётся у @BotFather, числовой id показывает @userinfobot; администратор должен написать боту /start.
 */
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const rl = createInterface({ input: process.stdin, output: process.stdout });

async function main() {
  const token = (await rl.question("Токен бота (от @BotFather): ")).trim();
  if (!/^\d+:[\w-]{30,}$/.test(token)) throw new Error("Токен выглядит неверно, нужен вид 123456789:AA…");
  const chatId = (await rl.question("Telegram ID администратора (число): ")).trim();
  if (!/^\d{5,15}$/.test(chatId)) throw new Error("ID — это число, например 123456789");

  await prisma.$transaction(
    Object.entries({ ADMIN_TELEGRAM_BOT_TOKEN: token, ADMIN_TELEGRAM_USER_ID: chatId }).map(([settingKey, settingValue]) =>
      prisma.systemSetting.update({ where: { settingKey }, data: { settingValue } }),
    ),
  );
  console.log("✓ Сохранено. Напишите боту /start и входите на /ru/admin");
}

main()
  .catch((error) => {
    console.error(`✗ ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
