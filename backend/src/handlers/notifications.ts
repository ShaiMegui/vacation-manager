import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { validateId } from "../lib/request";
import { requireSession } from "../lib/session";
import * as notifications from "../services/notifications";

export const parseList = (event: CommonEvent) => ({ session: requireSession(event) });

export const listNotifications = ({ session }: ReturnType<typeof parseList>) =>
  notifications.listNotifications(session.userId);

export const parseMarkRead = (event: CommonEvent) => ({
  session: requireSession(event),
  id: validateId(event),
});

export async function markRead({ session, id }: ReturnType<typeof parseMarkRead>) {
  await notifications.markNotificationRead(session.userId, id);
  return {};
}
