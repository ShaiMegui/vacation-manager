import { CommonEvent } from "commoneventframework/dist/types/commonEvent";
import { validateId } from "../lib/request";
import { requireSession } from "../lib/session";
import * as notifications from "../services/notifications";
import { Parsed } from "./types";

export const parseList = async (event: CommonEvent) => ({ session: await requireSession(event) });

export const listNotifications = ({ session }: Parsed<typeof parseList>) =>
  notifications.listNotifications(session.userId);

export const parseMarkRead = async (event: CommonEvent) => ({
  session: await requireSession(event),
  id: validateId(event),
});

export async function markRead({ session, id }: Parsed<typeof parseMarkRead>) {
  await notifications.markNotificationRead(session.userId, id);
  return {};
}
