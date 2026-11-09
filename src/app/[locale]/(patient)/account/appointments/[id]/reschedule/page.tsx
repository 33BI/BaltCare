import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/fields";
import { rescheduleAppointmentAction } from "@/features/booking/actions";
import { getServiceAvailability } from "@/features/booking/availability-service";
import { getAppointment } from "@/features/booking/booking-service";
import { SlotPicker } from "@/features/booking/components/slot-picker";
import { formatDateTime } from "@/features/booking/format";
import {
  first,
  parseChangeError,
  parseDateParam,
  parseInstant,
  parseUuid,
} from "@/features/booking/params";
import { formatDateKey, localDateOf } from "@/features/booking/time-zone";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type ReschedulePageProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<ReschedulePageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Appointments.reschedule" });
  return { title: t("title"), robots: { index: false } };
}

export default async function ReschedulePage({ params, searchParams }: ReschedulePageProps) {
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

  const [t, errors, intlLocale] = await Promise.all([
    getTranslations("Appointments.reschedule"),
    getTranslations("Booking.errors"),
    getLocale(),
  ]);
  const detailHref = `/account/appointments/${id}`;

  if (!appointment.canReschedule) {
    return (
      <>
        <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
        <FormNotice tone="error">{t("notAllowed")}</FormNotice>
        <Button asChild variant="secondary" className="self-start">
          <Link href={detailHref}>{t("back")}</Link>
        </Button>
      </>
    );
  }

  const query = await searchParams;
  const availability = await getServiceAvailability(appointment.serviceId);
  const selectedDate = parseDateParam(first(query["date"]));
  const requestedStart = parseInstant(first(query["start"]));
  const selectedSlot = availability?.days
    .flatMap((day) => day.slots)
    .find((slot) => slot.startsAt.getTime() === requestedStart?.getTime());
  const error = parseChangeError(first(query["error"]));

  return (
    <>
      <Link href={detailHref} className="text-sm font-semibold text-teal-strong hover:underline">
        {t("back")}
      </Link>
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <p className="text-ink-muted">
        {t("current", {
          when: formatDateTime(appointment.startsAt, intlLocale, appointment.timeZone),
        })}
      </p>
      {error ? <FormNotice tone="error">{errors(error)}</FormNotice> : null}
      {availability ? (
        <SlotPicker
          availability={availability}
          selectedDate={
            selectedSlot
              ? formatDateKey(localDateOf(selectedSlot.startsAt, appointment.timeZone))
              : selectedDate
          }
          selectedStart={selectedSlot?.startsAt.toISOString()}
          dateHref={(date) => `${detailHref}/reschedule?date=${date}`}
          slotHref={(startsAt) => {
            const date = formatDateKey(localDateOf(new Date(startsAt), appointment.timeZone));
            return `${detailHref}/reschedule?date=${date}&start=${encodeURIComponent(startsAt)}`;
          }}
        />
      ) : (
        <p className="text-ink-muted">{t("noTimes")}</p>
      )}
      {selectedSlot ? (
        <form
          action={rescheduleAppointmentAction}
          className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <input type="hidden" name="appointmentId" value={appointment.id} />
          <input type="hidden" name="startsAt" value={selectedSlot.startsAt.toISOString()} />
          <h2 className="text-lg font-semibold text-navy">{t("confirmTitle")}</h2>
          <p className="text-ink">
            {formatDateTime(selectedSlot.startsAt, intlLocale, appointment.timeZone)}
          </p>
          <Button type="submit">{t("confirm")}</Button>
        </form>
      ) : null}
    </>
  );
}
