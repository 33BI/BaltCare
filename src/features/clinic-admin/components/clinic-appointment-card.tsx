import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatTime } from "@/features/booking/format";
import { statusTone } from "@/features/booking/components/status-tone";
import { canRecordOutcome } from "@/features/booking/status";
import { formatEuroCents } from "@/lib/money";
import type { ClinicAppointment } from "../appointments-repository";
import { AppointmentActions, type StatusAction } from "./appointment-actions";

type ClinicAppointmentCardProps = {
  appointment: ClinicAppointment;
  clinicSlug: string;
  timeZone: string;
  now: Date;
  compact?: boolean;
};

export async function ClinicAppointmentCard({
  appointment,
  clinicSlug,
  timeZone,
  now,
  compact = false,
}: ClinicAppointmentCardProps) {
  const [locale, t, detail, common] = await Promise.all([
    getLocale(),
    getTranslations("ClinicAdmin.appointments"),
    getTranslations("Appointments.detail"),
    getTranslations("Common"),
  ]);

  const actions: StatusAction[] = [];
  if (appointment.status === "pending") {
    actions.push({ status: "confirmed", label: t("actions.confirm") });
  }
  if (appointment.status === "confirmed" && canRecordOutcome(appointment.startsAt, now)) {
    actions.push({ status: "completed", label: t("actions.complete") });
    actions.push({ status: "no_show", label: t("actions.noShow") });
  }
  if (appointment.status === "pending" || appointment.status === "confirmed") {
    actions.push({ status: "cancelled", label: t("actions.cancel") });
  }

  return (
    <article className="space-y-3 rounded-card border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-lg font-semibold text-navy">
          {compact
            ? `${formatTime(appointment.startsAt, locale, timeZone)}–${formatTime(appointment.endsAt, locale, timeZone)}`
            : formatDateTime(appointment.startsAt, locale, timeZone)}
        </h3>
        <Badge tone={statusTone[appointment.status]}>
          {detail(`statuses.${appointment.status}`)}
        </Badge>
        <Badge tone="mint">{common(`consultationType.${appointment.consultationType}`)}</Badge>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-ink">{t("patient")}</dt>
          <dd className="text-ink-muted">
            {appointment.patientName}
            {appointment.patientPhone ? ` · ${appointment.patientPhone}` : ""}
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">{t("doctor")}</dt>
          <dd className="text-ink-muted">{appointment.doctorName}</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">{t("service")}</dt>
          <dd className="text-ink-muted">
            {appointment.serviceName} · {formatEuroCents(appointment.priceCents, locale)}
          </dd>
        </div>
      </dl>
      {actions.length > 0 ? (
        <AppointmentActions
          clinicSlug={clinicSlug}
          appointmentId={appointment.id}
          actions={actions}
        />
      ) : null}
    </article>
  );
}
