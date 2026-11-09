import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { AppointmentCard } from "@/features/booking/components/appointment-card";
import { listAppointments } from "@/features/booking/booking-service";
import { bookingPolicy } from "@/features/booking/policy";
import type { AppointmentView } from "@/features/booking/types";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type AppointmentsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: AppointmentsPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("appointments"), robots: { index: false } };
}

async function AppointmentSection({
  id,
  title,
  emptyText,
  appointments,
}: {
  id: string;
  title: string;
  emptyText: string;
  appointments: AppointmentView[];
}) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-xl font-semibold text-navy">
        {title}
      </h2>
      {appointments.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-4">
          {appointments.map((appointment) => (
            <li key={appointment.id}>
              <AppointmentCard appointment={appointment} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AppointmentsPage({ params }: AppointmentsPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const [t, { upcoming, past }] = await Promise.all([
    getTranslations("Account.appointments"),
    listAppointments(user.id),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <AppointmentSection
        id="upcoming-heading"
        title={t("upcoming")}
        emptyText={t("emptyUpcoming")}
        appointments={upcoming}
      />
      {upcoming.length === 0 ? (
        <Button asChild variant="secondary" className="self-start">
          <Link href="/doctors">{t("findDoctors")}</Link>
        </Button>
      ) : null}
      <AppointmentSection
        id="past-heading"
        title={t("past")}
        emptyText={t("emptyPast")}
        appointments={past}
      />
      <p className="text-sm text-ink-muted">
        {t("policy", { hours: bookingPolicy.cancellationWindowHours })}
      </p>
    </>
  );
}
