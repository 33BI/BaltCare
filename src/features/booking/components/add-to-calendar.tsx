import { CalendarPlus, Download, ExternalLink, Navigation } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { AppointmentView } from "@/features/booking/types";
import { buildAppointmentEvent } from "@/features/calendar/appointment-event";
import { googleCalendarUrl, googleMapsDirectionsUrl } from "@/lib/calendar";
import { getEnvironment } from "@/lib/env";

const linkClassName =
  "press inline-flex min-h-11 items-center gap-2 rounded-control border border-navy/25 bg-surface px-4 text-sm font-semibold text-navy shadow-card transition-colors hover:bg-mint";

export async function AddToCalendar({
  appointment,
  locale,
}: {
  appointment: AppointmentView;
  locale: string;
}) {
  const t = await getTranslations("Appointments.calendar");
  const event = buildAppointmentEvent(appointment, {
    title: t("eventTitle", { doctor: appointment.doctor.displayName }),
    baseUrl: getEnvironment().NEXT_PUBLIC_APP_URL,
    locale,
  });

  return (
    <section aria-labelledby="calendar-heading" className="space-y-3">
      <h2 id="calendar-heading" className="text-xl font-semibold text-navy">
        {t("heading")}
      </h2>
      <p className="max-w-xl text-sm text-ink-muted">{t("note")}</p>
      <ul className="flex flex-wrap gap-3">
        <li>
          <a
            href={googleCalendarUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            <CalendarPlus aria-hidden="true" className="size-4" />
            {t("google")}
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </a>
        </li>
        <li>
          <a
            href={`/api/appointments/${appointment.id}/calendar?locale=${locale}`}
            download="baltcare-appointment.ics"
            className={linkClassName}
          >
            <Download aria-hidden="true" className="size-4" />
            {t("download")}
          </a>
        </li>
        <li>
          <a
            href={googleMapsDirectionsUrl(event.location)}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            <Navigation aria-hidden="true" className="size-4" />
            {t("directions")}
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </a>
        </li>
      </ul>
    </section>
  );
}
