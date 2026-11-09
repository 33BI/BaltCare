import { getEnvironment } from "@/lib/env";
import { formatDateTime } from "@/features/booking/format";
import { sendNotificationEmail, resolveEmailLocale } from "@/server/email/notification-email";
import {
  findRecipient,
  getPreferences,
  insertNotification,
  markDelivered,
  markFailed,
} from "./notification-repository";
import {
  hasInAppChannel,
  isAccountType,
  wantsEmail,
  type NotificationPayload,
  type NotificationType,
} from "./types";

export type NotifyInput = {
  userId: string;
  type: NotificationType;
  payload: NotificationPayload;
  path: string;
  dedupeKey?: string;
};

function describeFailure(error: unknown): string {
  if (error instanceof Error) {
    const code = "code" in error && typeof error.code === "string" ? ` ${error.code}` : "";
    return `${error.name}${code}`;
  }
  return "UnknownError";
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function notifyUser(input: NotifyInput): Promise<void> {
  const recipient = await findRecipient(input.userId);
  if (!recipient) {
    return;
  }
  const preferences = await getPreferences(input.userId);
  const dedupeKey = input.dedupeKey ?? null;

  if (hasInAppChannel(input.type)) {
    await insertNotification({
      userId: input.userId,
      type: input.type,
      channel: "in_app",
      status: "sent",
      payload: input.payload,
      dedupeKey,
    });
  }

  if (!wantsEmail(input.type, preferences) || isAccountType(input.type)) {
    return;
  }
  const emailId = await insertNotification({
    userId: input.userId,
    type: input.type,
    channel: "email",
    status: "pending",
    payload: input.payload,
    dedupeKey,
  });
  if (!emailId) {
    return;
  }

  const locale = resolveEmailLocale(recipient.preferredLanguage);
  const startsAt = text(input.payload["startsAt"]);
  const timeZone = text(input.payload["timeZone"]) || "UTC";
  try {
    await sendNotificationEmail({
      type: input.type,
      to: recipient.email,
      recipientName: recipient.name,
      preferredLanguage: recipient.preferredLanguage,
      when: startsAt === "" ? "" : formatDateTime(new Date(startsAt), locale, timeZone),
      doctor: text(input.payload["doctorName"]),
      clinic: text(input.payload["clinicName"]),
      decision: text(input.payload["decision"]),
      note: text(input.payload["note"]),
      url: `${getEnvironment().NEXT_PUBLIC_APP_URL}/${locale}${input.path}`,
    });
    await markDelivered(emailId);
  } catch (error) {
    await markFailed(emailId, describeFailure(error));
  }
}

export async function deliverAccountEmail(
  userId: string,
  type: "account_verification" | "password_reset",
  send: () => Promise<void>,
): Promise<void> {
  const emailId = await insertNotification({
    userId,
    type,
    channel: "email",
    status: "pending",
    payload: {},
    dedupeKey: null,
  });
  if (!emailId) {
    return;
  }
  try {
    await send();
    await markDelivered(emailId);
  } catch (error) {
    await markFailed(emailId, describeFailure(error));
  }
}
