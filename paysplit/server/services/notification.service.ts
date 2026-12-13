import type { NotificationType } from "@prisma/client";
import { serverEnv } from "@/lib/env";
import { db } from "@/server/db/prisma";
import { sendEmail } from "@/server/email/mailer";
import { isUniqueViolation } from "./income.service";

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  /** In-app path to open, e.g. "/transactions/PS-...". */
  href?: string;
  /** One notification per real-world event. Replays are no-ops. */
  dedupeKey: string;
}

/**
 * Tell a user something happened: an in-app notification and (if they allow
 * it and email is configured) an email. Best-effort and idempotent: it never
 * throws into the money flow, and the same event can't notify twice.
 */
export async function notify(input: NotifyInput): Promise<void> {
  try {
    const user = await db.user.findUnique({
      where: { id: input.userId },
      select: { email: true, notifyInApp: true, notifyEmail: true },
    });
    if (!user) return;

    let id: string | null = null;
    try {
      const created = await db.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          href: input.href,
          dedupeKey: input.dedupeKey,
          // Users who switched in-app off still get a row (it powers receipts) but it starts read.
          readAt: user.notifyInApp ? null : new Date(),
        },
      });
      id = created.id;
    } catch (e) {
      if (isUniqueViolation(e)) return; // already notified for this event
      throw e;
    }

    if (user.notifyEmail) {
      const base = serverEnv().NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
      const sent = await sendEmail({
        to: user.email,
        subject: input.title,
        title: input.title,
        body: input.body,
        ctaLabel: input.href ? "View in PaySplit" : undefined,
        ctaUrl: input.href ? `${base}${input.href}` : undefined,
      });
      if (sent) await db.notification.update({ where: { id }, data: { emailedAt: new Date() } });
    }
  } catch (e) {
    console.error("[notify] failed", input.dedupeKey, e instanceof Error ? e.message : e);
  }
}

export async function getNotifications(userId: string, take = 20) {
  const [items, unread] = await Promise.all([
    db.notification.findMany({
      where: { userId, readAt: null },
      orderBy: { createdAt: "desc" },
      take,
    }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  const recentRead =
    items.length < take
      ? await db.notification.findMany({
          where: { userId, readAt: { not: null } },
          orderBy: { createdAt: "desc" },
          take: take - items.length,
        })
      : [];
  return { items: [...items, ...recentRead], unread };
}

export async function markAllRead(userId: string) {
  await db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}

export async function markRead(userId: string, id: string) {
  await db.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
}
