import { IsNull } from "typeorm";
import { dataSource } from "../db/dataSource";
import { Notification } from "../entities/Notification";
import { HttpError } from "../lib/errors";

/** shortcut: only the 50 latest; paginate when users need to look further back. */
const MAX_LISTED = 50;

export async function listNotifications(userId: string) {
  const [notifications, unreadCount] = await Promise.all([
    dataSource.manager.find(Notification, {
      where: { userId },
      relations: { request: true },
      order: { createdAt: "DESC" },
      take: MAX_LISTED,
    }),
    dataSource.manager.countBy(Notification, { userId, readAt: IsNull() }),
  ]);
  return {
    unreadCount,
    items: notifications.map(({ id, type, readAt, createdAt, request }) => ({
      id,
      type,
      readAt,
      createdAt,
      requestId: request.id,
      startDate: request.startDate,
      endDate: request.endDate,
      comment: request.decisionComment,
    })),
  };
}

export async function markNotificationRead(userId: string, id: string): Promise<void> {
  const notification = await dataSource.manager.findOneBy(Notification, { id, userId });
  if (!notification) throw new HttpError(404, "NOTIFICATION_NOT_FOUND", "This notification does not exist.");
  if (notification.readAt) return;
  notification.readAt = new Date();
  await dataSource.manager.save(notification);
}
