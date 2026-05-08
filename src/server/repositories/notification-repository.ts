import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { notifications } from "@/db/schema";
import type { NotificationView } from "@/lib/hypothesis-types";

type NotificationRow = typeof notifications.$inferSelect;

function toView(row: NotificationRow): NotificationView {
  return {
    id: row.id,
    hypothesisId: row.hypothesisId,
    eventClusterId: row.eventClusterId,
    notificationType: row.notificationType,
    title: row.title,
    body: row.body,
    readAt: row.readAt,
    createdAt: row.createdAt,
  };
}

export async function listNotifications(limit = 20) {
  const rows = await db
    .select()
    .from(notifications)
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
  return rows.map(toView);
}

export async function createNotificationOnce(input: {
  body: string;
  eventClusterId?: string;
  hypothesisId: string;
  notificationType: string;
  title: string;
}) {
  const eventClause = input.eventClusterId
    ? eq(notifications.eventClusterId, input.eventClusterId)
    : isNull(notifications.eventClusterId);
  const existing = await db.query.notifications.findFirst({
    where: and(
      eq(notifications.hypothesisId, input.hypothesisId),
      eq(notifications.notificationType, input.notificationType),
      eq(notifications.title, input.title),
      eventClause,
    ),
  });

  if (existing) {
    return { ...toView(existing), created: false };
  }

  const id = randomUUID();
  await db.insert(notifications).values({
    id,
    body: input.body,
    eventClusterId: input.eventClusterId,
    hypothesisId: input.hypothesisId,
    notificationType: input.notificationType,
    title: input.title,
  });
  const row = await db.query.notifications.findFirst({ where: eq(notifications.id, id) });
  if (!row) {
    throw new Error("Notification create failed.");
  }

  return { ...toView(row), created: true };
}

export async function markNotificationRead(notificationId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date().toISOString(), updatedAt: sql`CURRENT_TIMESTAMP` })
    .where(eq(notifications.id, notificationId));
}

export async function markAllNotificationsRead() {
  await db
    .update(notifications)
    .set({ readAt: new Date().toISOString(), updatedAt: sql`CURRENT_TIMESTAMP` });
}
