"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { getRequestMeta } from "@/lib/auth/request";
import { issueSession } from "@/lib/auth/session";
import { getUserIdentity } from "@/lib/auth/user";
import { hasLocale } from "@/lib/i18n/config";
import { prisma } from "@/lib/prisma";
import { acceptInvitation, getInvitation, isWaliAccount, redeemLoginLink, unusablePasswordHash, WALI_LINK_SESSION_SECONDS } from "@/lib/wali/wali";

export type AcceptState = { error?: "name" | "invalid" | "expired" | "userAccount" };

/**
 * Принять приглашение вали. Регистрации нет: вали по ссылке пишет только имя и нажимает
 * «Принять» — сайт запоминает этот телефон (вход на год). Ссылка срабатывает один раз.
 * Ссылка «для входа» (loginFor) — тот же вали на новом телефоне: доступ только к подопечному, который её дал.
 */
export async function acceptInviteAction(lang: string, token: string, _prev: AcceptState, fd: FormData): Promise<AcceptState> {
  const locale = hasLocale(lang) ? lang : "ru";
  const inv = await getInvitation(token);
  if (!inv) return { error: "expired" };
  const meta = await getRequestMeta();
  const current = await getUserIdentity();

  if (inv.loginFor) {
    if (current && !(await isWaliAccount(current.id))) return { error: "userAccount" };
    const userId = await redeemLoginLink(token, current?.id ?? null, locale);
    if (!userId) return { error: "expired" };
    if (!current) await issueSession(userId, "user", meta, WALI_LINK_SESSION_SECONDS);
    await writeAudit({ actorUserId: userId, actorRole: "user", action: "wali.link_login", entityType: "user", entityId: userId, meta });
    redirect(`/${locale}/cabinet`);
  }

  if (current) {
    if (!(await isWaliAccount(current.id))) return { error: "userAccount" };
    const r = await acceptInvitation(token, current.id);
    if (!r.ok) return { error: "invalid" };
    await writeAudit({ actorUserId: current.id, actorRole: "user", action: "wali.accepted", entityType: "wali_relationship", entityId: r.relationshipId, meta });
    redirect(`/${locale}/cabinet`);
  }

  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 100) return { error: "name" };

  const role = await prisma.role.findUniqueOrThrow({ where: { code: "wali" }, select: { id: true } });
  const now = new Date();
  const user = await prisma.user.create({
    data: { waliName: name, passwordHash: await unusablePasswordHash(), status: "active", lastLoginAt: now, preferredLanguageCode: locale, roles: { create: { roleId: role.id } } },
    select: { id: true },
  });
  const r = await acceptInvitation(token, user.id);
  if (!r.ok) {
    await prisma.user.delete({ where: { id: user.id } });
    return { error: "expired" };
  }
  await issueSession(user.id, "user", meta, WALI_LINK_SESSION_SECONDS);
  await writeAudit({ actorUserId: user.id, actorRole: "user", action: "wali.registered", entityType: "wali_relationship", entityId: r.relationshipId, meta });
  redirect(`/${locale}/cabinet`);
}
