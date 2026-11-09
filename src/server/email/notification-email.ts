import { createTranslator } from "next-intl";
import type en from "../../../messages/en.json";
import type { NotificationType } from "@/features/notifications/types";
import { defaultLocale, isLocale, type Locale } from "@/i18n/routing";
import { sendEmail } from "./mailer";

export type NotificationEmailContent = {
  type: Exclude<NotificationType, "account_verification" | "password_reset">;
  to: string;
  recipientName: string;
  preferredLanguage: string;
  when: string;
  doctor: string;
  clinic: string;
  decision: string;
  note: string;
  url: string;
};

type Messages = typeof en;

async function loadMessages(locale: Locale): Promise<Messages> {
  const loaded = (await import(`../../../messages/${locale}.json`)) as { default: Messages };
  return loaded.default;
}

export function resolveEmailLocale(preferredLanguage: string): Locale {
  return isLocale(preferredLanguage) ? preferredLanguage : defaultLocale;
}

export async function sendNotificationEmail(content: NotificationEmailContent): Promise<void> {
  const locale = resolveEmailLocale(content.preferredLanguage);
  const messages = await loadMessages(locale);
  const key = content.type;
  const translator = createTranslator({ locale, messages, namespace: "Email.notification" });
  const shared = createTranslator({ locale, messages, namespace: "Email" });

  const values = {
    name: content.recipientName,
    when: content.when,
    doctor: content.doctor,
    clinic: content.clinic,
    decision:
      content.decision === ""
        ? ""
        : translator(`decisions.${content.decision as "pending" | "verified" | "rejected"}`),
    note: content.note,
  };
  const subject = translator(`${key}.subject`, values);
  const body = translator(`${key}.body`, values);
  const lines = [shared("greeting", { name: content.recipientName }), "", body];
  if (content.note !== "") {
    lines.push("", translator("noteLine", { note: content.note }));
  }
  lines.push("", content.url, "", translator("footer"));

  await sendEmail({ to: content.to, subject, text: lines.join("\n") });
}
