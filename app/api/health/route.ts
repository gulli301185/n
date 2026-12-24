import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

const headers = { "Cache-Control": "no-store" };

/**
 * Проверка состояния. Без параметров — «процесс отвечает» (healthcheck контейнера): база сюда
 * не входит, иначе при её сбое Traefik убрал бы и публичные страницы, которые работают без неё.
 * ?ready=1 — вместе с базой данных (проверка после развёртывания, мониторинг).
 */
export async function GET(request: Request) {
  await connection();
  if (new URL(request.url).searchParams.get("ready") !== "1") return Response.json({ status: "ok" }, { headers });
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", database: "ok" }, { headers });
  } catch (error) {
    console.error("[health] database unavailable", error instanceof Error ? error.message : error);
    return Response.json({ status: "error", database: "unavailable" }, { status: 503, headers });
  }
}
