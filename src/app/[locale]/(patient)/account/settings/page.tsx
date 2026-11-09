import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotificationPreferencesForm } from "@/features/notifications/components/notification-preferences-form";
import { getPreferences } from "@/features/notifications/notification-repository";
import { ChangePasswordForm } from "@/features/patients/components/change-password-form";
import { DeleteAccountForm } from "@/features/patients/components/delete-account-form";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type SettingsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: SettingsPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("settings"), robots: { index: false } };
}

export default async function SettingsPage({ params }: SettingsPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, notifications, preferences] = await Promise.all([
    getTranslations("Account.settings"),
    getTranslations("Notifications.preferences"),
    getPreferences(user.id),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <section aria-labelledby="notifications-heading" className="space-y-3">
        <h2 id="notifications-heading" className="text-xl font-semibold text-navy">
          {notifications("title")}
        </h2>
        <p className="max-w-xl text-ink-muted">{notifications("text")}</p>
        <NotificationPreferencesForm preferences={preferences} />
      </section>
      <section aria-labelledby="password-heading" className="space-y-3">
        <h2 id="password-heading" className="text-xl font-semibold text-navy">
          {t("password.title")}
        </h2>
        <ChangePasswordForm />
      </section>
      <section aria-labelledby="delete-heading" className="space-y-3">
        <h2 id="delete-heading" className="text-xl font-semibold text-navy">
          {t("delete.title")}
        </h2>
        <p className="max-w-xl text-ink-muted">{t("delete.text")}</p>
        <DeleteAccountForm />
      </section>
    </>
  );
}
