import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/fields";
import { cancelAppointmentAction } from "@/features/booking/actions";
import { getAppointment } from "@/features/booking/booking-service";
import { AppointmentDetails } from "@/features/booking/components/appointment-details";
import { first, parseChangeError, parseNotice, parseUuid } from "@/features/booking/params";
import { bookingPolicy } from "@/features/booking/policy";
import { isActiveStatus } from "@/features/booking/status";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type AppointmentPageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<AppointmentPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Appointments.detail" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AppointmentPage({ params, searchParams }: AppointmentPageProps) {
  const locale = await resolveLocale(params);
  const { id: rawId } = await params;
  const id = parseUuid(rawId);
  if (!id) {
    notFound();
  }
  const user = await requirePatient(locale);
  const appointment = await getAppointment(user.id, id);
  if (!appointment) {
    notFound();
  }

  const query = await searchParams;
  const notice = parseNotice(first(query["notice"]));
  const error = parseChangeError(first(query["error"]));
  const showsConfirmedNotice =
    (notice === "booked" || notice === "rescheduled") && appointment.status === "confirmed";
  const showsCancelledNotice = notice === "cancelled" && appointment.status === "cancelled";
  const isCancelPrompt = first(query["confirm"]) === "cancel" && appointment.canCancel;
  const t = await getTranslations("Appointments.detail");
  const errors = await getTranslations("Booking.errors");
  const actions = await getTranslations("Appointments.actions");

  return (
    <>
      <Link
        href="/account/appointments"
        className="text-sm font-semibold text-teal-strong hover:underline"
      >
        {t("back")}
      </Link>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      {showsConfirmedNotice ? (
        <FormNotice tone="success">
          {notice === "booked" ? t("notices.booked") : t("notices.rescheduled")}
        </FormNotice>
      ) : null}
      {showsCancelledNotice ? (
        <FormNotice tone="success">{t("notices.cancelled")}</FormNotice>
      ) : null}
      {error ? <FormNotice tone="error">{errors(error)}</FormNotice> : null}

      <AppointmentDetails
        startsAt={appointment.startsAt}
        timeZone={appointment.timeZone}
        doctorName={appointment.doctor.displayName}
        doctorTitle={appointment.doctor.professionalTitle}
        clinicName={appointment.clinic.displayName}
        address={appointment.clinic.address}
        cityName={appointment.clinic.cityName}
        serviceName={appointment.serviceName}
        durationMinutes={appointment.durationMinutes}
        consultationType={appointment.consultationType}
        priceCents={appointment.priceCents}
        status={appointment.status}
      />

      {isActiveStatus(appointment.status) ? (
        <section aria-labelledby="manage-heading" className="space-y-3">
          <h2 id="manage-heading" className="text-xl font-semibold text-navy">
            {t("manage")}
          </h2>
          <p className="text-sm text-ink-muted">
            {appointment.canCancel
              ? actions("policy", { hours: bookingPolicy.cancellationWindowHours })
              : actions("tooLate", { hours: bookingPolicy.cancellationWindowHours })}
          </p>
          {isCancelPrompt ? (
            <form
              action={cancelAppointmentAction}
              className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
            >
              <input type="hidden" name="appointmentId" value={appointment.id} />
              <h3 className="text-lg font-semibold text-navy">{actions("cancelTitle")}</h3>
              <p className="text-ink-muted">{actions("cancelText")}</p>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" className="bg-red-700 text-white hover:bg-red-800">
                  {actions("cancelConfirm")}
                </Button>
                <Button asChild variant="secondary">
                  <Link href={`/account/appointments/${appointment.id}`}>{actions("keep")}</Link>
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              {appointment.canReschedule ? (
                <Button asChild variant="secondary">
                  <Link href={`/account/appointments/${appointment.id}/reschedule`}>
                    {actions("reschedule")}
                  </Link>
                </Button>
              ) : null}
              {appointment.canCancel ? (
                <Button asChild variant="secondary">
                  <Link href={`/account/appointments/${appointment.id}?confirm=cancel`}>
                    {actions("cancel")}
                  </Link>
                </Button>
              ) : null}
            </div>
          )}
        </section>
      ) : null}
    </>
  );
}
