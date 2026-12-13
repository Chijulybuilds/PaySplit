"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, type ActionResult } from "@/lib/errors";
import { idSchema } from "@/lib/schemas";
import { requireUser } from "@/server/auth/session";
import { getNotifications, markAllRead, markRead } from "@/server/services/notification.service";

export async function loadNotificationsAction() {
  const user = await requireUser();
  const { items, unread } = await getNotifications(user.id);
  return {
    unread,
    items: items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      href: n.href,
      read: n.readAt != null,
      createdAt: n.createdAt.toISOString(),
    })),
  };
}

export async function markAllReadAction(): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await markAllRead(user.id);
    revalidatePath("/", "layout");
    return ok();
  } catch (e) {
    return fail(e);
  }
}

export async function markReadAction(id: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await markRead(user.id, idSchema.parse(id));
    return ok();
  } catch (e) {
    return fail(e);
  }
}
