import { hypothesisStatusLabel } from "@/lib/hypothesis-types";
import {
  createNotificationOnce,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/repositories/notification-repository";
import { listHypotheses } from "@/server/repositories/hypothesis-repository";

function dateValue(value?: string | null) {
  return value ? Date.parse(value) : Number.NaN;
}

export async function createNewEvidenceNotification(input: {
  eventClusterId: string;
  eventTitle: string;
  hypothesisId: string;
  hypothesisThesis: string;
}) {
  return createNotificationOnce({
    body: `假设「${input.hypothesisThesis}」出现新的关联事件，建议检查证据变化。`,
    eventClusterId: input.eventClusterId,
    hypothesisId: input.hypothesisId,
    notificationType: "new_evidence",
    title: `新证据：${input.eventTitle}`,
  });
}

export async function createValidationTaskEvidenceNotification(input: {
  eventTitle: string;
  hypothesisId: string;
  taskTitle: string;
}) {
  return createNotificationOnce({
    body: `验证任务「${input.taskTitle}」出现可补充的新证据，请判断假设是增强、削弱还是无结论。`,
    hypothesisId: input.hypothesisId,
    notificationType: "validation_task_evidence",
    title: `验证任务有新证据：${input.eventTitle}`,
  });
}

export async function refreshDueReviewNotifications(now = new Date()) {
  const hypotheses = await listHypotheses();
  let created = 0;

  for (const hypothesis of hypotheses) {
    if (["archived", "realized", "invalidated"].includes(hypothesis.status)) {
      continue;
    }

    const reviewAt = dateValue(hypothesis.reviewAt);
    if (!Number.isFinite(reviewAt) || reviewAt > now.getTime()) {
      continue;
    }

    const notification = await createNotificationOnce({
      body: `当前状态为「${hypothesisStatusLabel[hypothesis.status]}」，请补充复盘记录或调整状态。`,
      hypothesisId: hypothesis.id,
      notificationType: "review_due",
      title: `复盘到期：${hypothesis.thesis}`,
    });
    if (notification.created) {
      created += 1;
    }
  }

  return { dueReviewNotifications: created };
}

export async function refreshNotifications() {
  const due = await refreshDueReviewNotifications();
  const notifications = await listNotifications();

  return {
    ...due,
    notifications,
    unreadCount: notifications.filter((item) => !item.readAt).length,
  };
}

export async function readNotifications(input: { all?: boolean; notificationId?: string }) {
  if (input.all) {
    await markAllNotificationsRead();
  } else if (input.notificationId) {
    await markNotificationRead(input.notificationId);
  }

  return refreshNotifications();
}
