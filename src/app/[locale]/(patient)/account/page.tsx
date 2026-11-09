import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { listAppointments } from "@/features/booking/booking-service";
import { AppointmentCard } from "@/features/booking/components/appointment-card";
import { DoctorCard } from "@/features/doctors/components/doctor-card";
import { listFavoriteDoctors } from "@/features/patients/patient-service";
import { HomeSearchForm } from "@/features/search/components/home-search-form";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type AccountPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: AccountPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("overview"), robots: { index: false } };
}

export default async function AccountOverviewPage({ params }: AccountPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, favorites, appointments] = await Promise.all([
    getTranslations("Account.overview"),
    listFavoriteDoctors(user.id, locale),
    listAppointments(user.id),
  ]);
  const upcoming = appointments.upcoming.slice(0, 3);
  const preview = favorites.slice(0, 3);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("welcome", { name: user.name })}</h1>

      <section aria-labelledby="quick-search-heading" className="space-y-3">
        <h2 id="quick-search-heading" className="text-xl font-semibold text-navy">
          {t("quickSearch")}
        </h2>
        <HomeSearchForm />
      </section>

      <section aria-labelledby="upcoming-heading" className="space-y-3">
        <h2 id="upcoming-heading" className="text-xl font-semibold text-navy">
          {t("upcoming")}
        </h2>
        {upcoming.length === 0 ? (
          <div className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
            <p className="text-ink-muted">{t("noUpcoming")}</p>
          </div>
        ) : (
          <>
            <ul className="space-y-4">
              {upcoming.map((appointment) => (
                <li key={appointment.id}>
                  <AppointmentCard appointment={appointment} />
                </li>
              ))}
            </ul>
            <Link
              href="/account/appointments"
              className="text-sm font-semibold text-teal-strong hover:underline"
            >
              {t("seeAllAppointments")}
            </Link>
          </>
        )}
      </section>

      <section aria-labelledby="saved-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <h2 id="saved-heading" className="text-xl font-semibold text-navy">
            {t("saved")}
          </h2>
          {favorites.length > 0 ? (
            <Link
              href="/account/favorites"
              className="text-sm font-semibold text-teal-strong hover:underline"
            >
              {t("seeAllSaved")}
            </Link>
          ) : null}
        </div>
        {preview.length === 0 ? (
          <div className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
            <p className="text-ink-muted">{t("noSaved")}</p>
            <Button asChild variant="secondary">
              <Link href="/doctors">{t("findDoctors")}</Link>
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {preview.map((doctor) => (
              <li key={doctor.slug}>
                <DoctorCard
                  doctor={doctor}
                  favorite={{ isSignedIn: true, isFavorite: true, returnPath: "/account" }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
