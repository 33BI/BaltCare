import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MarkReadForm } from "@/features/notifications/components/mark-read-form";
import { NotificationList } from "@/features/notifications/components/notification-list";
import {
  countUnread,
  listInAppNotifications,
} from "@/features/notifications/notification-repository";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type NotificationsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: NotificationsPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("notifications"), robots: { index: false } };
}

export default async function NotificationsPage({ params }: NotificationsPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, items, unread] = await Promise.all([
    getTranslations("Notifications"),
    listInAppNotifications(user.id),
    countUnread(user.id),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <p className="text-sm text-ink-muted">
        <Link href="/account/settings" className="font-semibold text-teal-strong hover:underline">
          {t("managePreferences")}
        </Link>
      </p>
      {items.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <>
          {unread > 0 ? <MarkReadForm /> : null}
          <NotificationList items={items} />
        </>
      )}
    </>
  );
}
