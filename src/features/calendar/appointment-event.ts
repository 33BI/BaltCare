import type { AppointmentView } from "@/features/booking/types";
import type { CalendarEvent } from "@/lib/calendar";

type EventOptions = {
  title: string;
  baseUrl: string;
  locale: string;
};

export function buildAppointmentEvent(
  appointment: AppointmentView,
  options: EventOptions,
): CalendarEvent {
  const location = `${appointment.clinic.address}, ${appointment.clinic.cityName}`;
  return {
    uid: `${appointment.id}@baltcare`,
    title: options.title,
    description: `${appointment.clinic.displayName}, ${location}`,
    location,
    startsAt: appointment.startsAt,
    endsAt: appointment.endsAt,
    url: `${options.baseUrl}/${options.locale}/account/appointments/${appointment.id}`,
  };
}
