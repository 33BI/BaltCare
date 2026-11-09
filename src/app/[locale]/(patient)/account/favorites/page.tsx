import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/features/doctors/components/doctor-card";
import { listFavoriteDoctors } from "@/features/patients/patient-service";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type FavoritesPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: FavoritesPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("favorites"), robots: { index: false } };
}

export default async function FavoritesPage({ params }: FavoritesPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, favorites] = await Promise.all([
    getTranslations("Account.favorites"),
    listFavoriteDoctors(user.id, locale),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      {favorites.length === 0 ? (
        <div className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="text-ink-muted">{t("empty")}</p>
          <Button asChild variant="secondary">
            <Link href="/doctors">{t("findDoctors")}</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {favorites.map((doctor) => (
            <li key={doctor.slug}>
              <DoctorCard
                doctor={doctor}
                favorite={{ isSignedIn: true, isFavorite: true, returnPath: "/account/favorites" }}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
