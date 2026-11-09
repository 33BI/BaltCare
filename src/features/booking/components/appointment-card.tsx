import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { DoctorAvatar } from "@/features/doctors/components/doctor-avatar";
import { Link } from "@/i18n/navigation";
import { formatDateTime } from "../format";
import { statusTone } from "./status-tone";
import type { AppointmentView } from "../types";

export async function AppointmentCard({ appointment }: { appointment: AppointmentView }) {
  const [locale, t, common] = await Promise.all([
    getLocale(),
    getTranslations("Appointments.detail"),
    getTranslations("Common"),
  ]);

  return (
    <article className="flex gap-4 rounded-card border border-line bg-surface p-4 shadow-card">
      <DoctorAvatar name={appointment.doctor.displayName} />
      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-lg font-semibold text-navy">
          <Link href={`/account/appointments/${appointment.id}`} className="hover:underline">
            {appointment.doctor.displayName}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">
          {appointment.doctor.professionalTitle} · {appointment.clinic.displayName},{" "}
          {appointment.clinic.cityName}
        </p>
        <p className="text-ink">
          {formatDateTime(appointment.startsAt, locale, appointment.timeZone)}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge tone={statusTone[appointment.status]}>{t(`statuses.${appointment.status}`)}</Badge>
          <Badge tone="mint">{common(`consultationType.${appointment.consultationType}`)}</Badge>
        </div>
      </div>
    </article>
  );
}
