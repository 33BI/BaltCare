import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { listClinicAppointments } from "@/features/clinic-admin/appointments-repository";
import { getClinicOverview } from "@/features/clinic-admin/clinic-profile-repository";
import { ClinicAppointmentCard } from "@/features/clinic-admin/components/clinic-appointment-card";
import { dayRange } from "@/features/clinic-admin/dates";
import { addDays, localDateOf } from "@/features/booking/time-zone";
import { resolveLocale } from "@/i18n/locale";

type OverviewProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: OverviewProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("overview"), robots: { index: false } };
}

export default async function ClinicOverviewPage({ params }: OverviewProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const now = new Date();
  const today = localDateOf(now, clinic.timeZone);
  const todayRange = dayRange(today, clinic.timeZone);
  const weekRange = { from: todayRange.from, to: dayRange(addDays(today, 6), clinic.timeZone).to };

  const [t, overview, todays] = await Promise.all([
    getTranslations("ClinicAdmin.overview"),
    getClinicOverview(clinic.clinicId, todayRange, weekRange),
    listClinicAppointments(clinic.clinicId, todayRange),
  ]);
  const stats = [
    { key: "today", value: overview.appointmentsToday },
    { key: "week", value: overview.appointmentsNextSevenDays },
    { key: "doctors", value: overview.doctorCount },
    { key: "services", value: overview.activeServiceCount },
  ] as const;

  return (
    <>
      {clinic.verificationStatus === "verified" ? null : (
        <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
          {t("pendingNotice")}
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="rounded-card border border-line bg-surface p-4 shadow-card"
          >
            <dd className="text-3xl font-semibold text-navy">{stat.value}</dd>
            <dt className="text-sm text-ink-muted">{t(`stats.${stat.key}`)}</dt>
          </div>
        ))}
      </dl>
      <section aria-labelledby="today-heading" className="space-y-3">
        <h2 id="today-heading" className="text-xl font-semibold text-navy">
          {t("todayHeading")}
        </h2>
        {todays.length === 0 ? (
          <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
            {t("noToday")}
          </p>
        ) : (
          <ul className="space-y-3">
            {todays.map((appointment) => (
              <li key={appointment.id}>
                <ClinicAppointmentCard
                  appointment={appointment}
                  clinicSlug={slug}
                  timeZone={clinic.timeZone}
                  now={now}
                  compact
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
