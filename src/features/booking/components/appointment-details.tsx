import { CalendarClock, MapPin, Stethoscope, Wallet } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { formatEuroCents } from "@/lib/money";
import { formatDateTime, timeZoneLabel } from "../format";
import { statusTone } from "./status-tone";
import type { AppointmentStatus } from "../status";
import type { ConsultationTypeValue } from "@/features/search/search-criteria";

type AppointmentDetailsProps = {
  startsAt: Date;
  timeZone: string;
  doctorName: string;
  doctorTitle: string;
  clinicName: string;
  address: string;
  cityName: string;
  serviceName: string;
  durationMinutes: number;
  consultationType: ConsultationTypeValue;
  priceCents: number;
  status?: AppointmentStatus;
};

export async function AppointmentDetails(props: AppointmentDetailsProps) {
  const [locale, t, common] = await Promise.all([
    getLocale(),
    getTranslations("Appointments.detail"),
    getTranslations("Common"),
  ]);

  return (
    <dl className="grid gap-4 rounded-card border border-line bg-surface p-5 shadow-card sm:grid-cols-2">
      {props.status ? (
        <div className="sm:col-span-2">
          <dt className="sr-only">{t("status")}</dt>
          <dd>
            <Badge tone={statusTone[props.status]}>{t(`statuses.${props.status}`)}</Badge>
          </dd>
        </div>
      ) : null}
      <div>
        <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarClock aria-hidden="true" className="size-5 shrink-0 text-teal-strong" />
          {t("when")}
        </dt>
        <dd className="pl-7 text-ink">{formatDateTime(props.startsAt, locale, props.timeZone)}</dd>
        <dd className="pl-7 text-sm text-ink-muted">
          {common("minutes", { count: props.durationMinutes })} ·{" "}
          {timeZoneLabel(props.startsAt, locale, props.timeZone)}
        </dd>
      </div>
      <div>
        <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Stethoscope aria-hidden="true" className="size-5 shrink-0 text-teal-strong" />
          {t("doctor")}
        </dt>
        <dd className="pl-7 text-ink">{props.doctorName}</dd>
        <dd className="pl-7 text-sm text-ink-muted">{props.doctorTitle}</dd>
      </div>
      <div>
        <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
          <MapPin aria-hidden="true" className="size-5 shrink-0 text-teal-strong" />
          {t("clinic")}
        </dt>
        <dd className="pl-7 text-ink">{props.clinicName}</dd>
        <dd className="pl-7 text-sm text-ink-muted">
          {props.address}, {props.cityName}
        </dd>
      </div>
      <div>
        <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Wallet aria-hidden="true" className="size-5 shrink-0 text-teal-strong" />
          {t("service")}
        </dt>
        <dd className="pl-7 text-ink">
          {props.serviceName} · {common(`consultationType.${props.consultationType}`)}
        </dd>
        <dd className="pl-7 text-sm font-semibold text-navy">
          {formatEuroCents(props.priceCents, locale)}
        </dd>
      </div>
    </dl>
  );
}
