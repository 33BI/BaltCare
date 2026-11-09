import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePlatformAdmin } from "@/features/admin/access";
import { TwoFactorSetup } from "@/features/admin/components/two-factor-setup";
import { resolveLocale } from "@/i18n/locale";

type SecurityProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: SecurityProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("security"), robots: { index: false } };
}

export default async function AdminSecurityPage({ params }: SecurityProps) {
  const locale = await resolveLocale(params);
  const admin = await requirePlatformAdmin(locale, { allowWithoutTwoFactor: true });
  const t = await getTranslations("Admin.security");

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      {admin.twoFactorEnabled ? null : (
        <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">{t("required")}</p>
      )}
      <TwoFactorSetup enabled={admin.twoFactorEnabled} />
    </>
  );
}
