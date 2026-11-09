import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { notificationPreferences, notifications, user } from "@/server/db/schema";
import {
  defaultPreferences,
  type NotificationPayload,
  type NotificationPreferences,
} from "./types";

export type NotificationRow = typeof notifications.$inferSelect;

export type Recipient = {
  id: string;
  name: string;
  email: string;
  preferredLanguage: string;
};

export async function findRecipient(userId: string): Promise<Recipient | null> {
  const [row] = await getDatabase()
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      preferredLanguage: user.preferredLanguage,
    })
    .from(user)
    .where(eq(user.id, userId));
  return row ?? null;
}

export async function getPreferences(userId: string): Promise<NotificationPreferences> {
  const [row] = await getDatabase()
    .select({
      emailBookingUpdates: notificationPreferences.emailBookingUpdates,
      emailReminders: notificationPreferences.emailReminders,
    })
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId));
  return row ?? defaultPreferences;
}

export async function savePreferences(
  userId: string,
  preferences: NotificationPreferences,
): Promise<void> {
  await getDatabase()
    .insert(notificationPreferences)
    .values({ userId, ...preferences })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: { ...preferences, updatedAt: new Date() },
    });
}

export async function insertNotification(input: {
  userId: string;
  type: string;
  channel: "in_app" | "email";
  status: "pending" | "sent";
  payload: NotificationPayload;
  dedupeKey: string | null;
}): Promise<string | null> {
  const [row] = await getDatabase()
    .insert(notifications)
    .values({
      userId: input.userId,
      type: input.type,
      channel: input.channel,
      status: input.status,
      payload: input.payload,
      dedupeKey: input.dedupeKey,
      sentAt: input.status === "sent" ? new Date() : null,
    })
    .onConflictDoNothing()
    .returning({ id: notifications.id });
  return row?.id ?? null;
}

export async function markDelivered(id: string): Promise<void> {
  await getDatabase()
    .update(notifications)
    .set({ status: "sent", sentAt: new Date(), failureReason: null })
    .where(eq(notifications.id, id));
}

export async function markFailed(id: string, reason: string): Promise<void> {
  await getDatabase()
    .update(notifications)
    .set({ status: "failed", failureReason: reason.slice(0, 200) })
    .where(eq(notifications.id, id));
}

export async function listInAppNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationRow[]> {
  return getDatabase()
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.channel, "in_app")))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function countUnread(userId: string): Promise<number> {
  const [row] = await getDatabase()
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.channel, "in_app"),
        isNull(notifications.readAt),
      ),
    );
  return row?.total ?? 0;
}

export async function markAllRead(userId: string): Promise<void> {
  await getDatabase()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.channel, "in_app"),
        isNull(notifications.readAt),
      ),
    );
}

export async function countFailedSince(since: Date): Promise<number> {
  const [row] = await getDatabase()
    .select({ total: sql<number>`count(*)`.mapWith(Number) })
    .from(notifications)
    .where(and(eq(notifications.status, "failed"), sql`${notifications.createdAt} >= ${since}`));
  return row?.total ?? 0;
}
