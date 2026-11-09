import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ProfileForm } from "@/features/patients/components/profile-form";
import { findPreferredCitySlug } from "@/features/patients/patient-repository";
import { listCities } from "@/features/specialties/specialty-repository";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type ProfilePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("profile"), robots: { index: false } };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, cities, preferredCity] = await Promise.all([
    getTranslations("Account.profile"),
    listCities(),
    findPreferredCitySlug(user.id),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <ProfileForm
        email={user.email}
        cities={cities}
        initialValues={{
          name: user.name,
          phone: user.phone ?? "",
          preferredLanguage: user.preferredLanguage,
          country: user.country ?? "",
          preferredCity: preferredCity ?? "",
        }}
      />
    </>
  );
}
