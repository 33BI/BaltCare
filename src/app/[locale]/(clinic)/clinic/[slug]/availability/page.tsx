import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { first, parseUuid } from "@/features/booking/params";
import { formatDateTime, timeZoneLabel } from "@/features/booking/format";
import { formatMinutes } from "@/features/booking/time-zone";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import {
  addExceptionAction,
  addRuleAction,
  deleteExceptionAction,
  deleteRuleAction,
} from "@/features/clinic-admin/actions";
import { ActionForm, FormInput, FormSelect, SubmitButton } from "@/components/forms/action-form";
import { weekdayLabel } from "@/features/clinic-admin/dates";
import { listClinicDoctors } from "@/features/clinic-admin/doctors-repository";
import { listDoctorSchedule } from "@/features/clinic-admin/schedule-repository";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

type AvailabilityProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const weekdays = [1, 2, 3, 4, 5, 6, 7] as const;

export async function generateMetadata({
  params,
}: Pick<AvailabilityProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("availability"), robots: { index: false } };
}

export default async function ClinicAvailabilityPage({ params, searchParams }: AvailabilityProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, intlLocale, doctors] = await Promise.all([
    getTranslations("ClinicAdmin.availability"),
    getLocale(),
    listClinicDoctors(clinic.clinicId, locale),
  ]);
  if (doctors.length === 0) {
    return (
      <>
        <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
        <p className="text-ink-muted">{t("noDoctors")}</p>
      </>
    );
  }

  const requested = parseUuid(first((await searchParams)["doctor"]) ?? undefined);
  const doctor = doctors.find((candidate) => candidate.id === requested) ?? doctors[0];
  const now = new Date();
  const schedule = doctor ? await listDoctorSchedule(clinic.clinicId, doctor.id, now) : null;
  if (!doctor || !schedule) {
    return null;
  }
  const zone = timeZoneLabel(now, intlLocale, clinic.timeZone);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <nav aria-label={t("doctorLabel")}>
        <ul className="flex flex-wrap gap-2">
          {doctors.map((candidate) => (
            <li key={candidate.id}>
              <Link
                href={`/clinic/${slug}/availability?doctor=${candidate.id}`}
                aria-current={candidate.id === doctor.id ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold",
                  candidate.id === doctor.id
                    ? "border-navy bg-brand text-white"
                    : "border-line bg-surface text-navy hover:bg-mint",
                )}
              >
                {candidate.displayName}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className="text-sm text-ink-muted">{t("timeZone", { zone, name: clinic.timeZone })}</p>

      <section aria-labelledby="hours-heading" className="space-y-3">
        <h3 id="hours-heading" className="text-xl font-semibold text-navy">
          {t("hours")}
        </h3>
        <ul className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
          {weekdays.map((weekday) => {
            const rules = schedule.rules.filter((rule) => rule.weekday === weekday);
            return (
              <li key={weekday} className="flex flex-wrap items-start gap-x-6 gap-y-2 p-4">
                <span className="w-32 font-semibold text-ink capitalize">
                  {weekdayLabel(weekday, intlLocale)}
                </span>
                {rules.length === 0 ? (
                  <span className="text-ink-muted">{t("closed")}</span>
                ) : (
                  <ul className="flex flex-wrap gap-3">
                    {rules.map((rule) => (
                      <li key={rule.id}>
                        <ActionForm
                          action={deleteRuleAction}
                          hidden={{ clinicSlug: slug }}
                          className="flex flex-wrap items-center gap-2 space-y-0"
                        >
                          <input type="hidden" name="id" value={rule.id} />
                          <span className="text-ink">
                            {formatMinutes(rule.startMinute)}–{formatMinutes(rule.endMinute)}
                          </span>
                          <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
                            {t("remove")}
                          </SubmitButton>
                        </ActionForm>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <ActionForm
          action={addRuleAction}
          hidden={{ clinicSlug: slug }}
          className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <input type="hidden" name="doctorId" value={doctor.id} />
          <h4 className="text-lg font-semibold text-navy">{t("addHours")}</h4>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormSelect
              name="weekday"
              label={t("weekday")}
              options={weekdays.map((weekday) => ({
                value: String(weekday),
                label: weekdayLabel(weekday, intlLocale),
              }))}
            />
            <FormInput
              name="startMinute"
              label={t("from")}
              type="time"
              defaultValue="09:00"
              required
            />
            <FormInput name="endMinute" label={t("to")} type="time" defaultValue="17:00" required />
          </div>
          <SubmitButton>{t("addHoursSubmit")}</SubmitButton>
        </ActionForm>
      </section>

      <section aria-labelledby="exceptions-heading" className="space-y-3">
        <h3 id="exceptions-heading" className="text-xl font-semibold text-navy">
          {t("exceptions")}
        </h3>
        {schedule.exceptions.length === 0 ? (
          <p className="text-ink-muted">{t("noExceptions")}</p>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
            {schedule.exceptions.map((exception) => (
              <li key={exception.id} className="p-4">
                <ActionForm
                  action={deleteExceptionAction}
                  hidden={{ clinicSlug: slug }}
                  className="flex flex-wrap items-center justify-between gap-3 space-y-0"
                >
                  <input type="hidden" name="id" value={exception.id} />
                  <span className="text-ink">
                    <span className="font-semibold">{t(`kinds.${exception.kind}`)}</span>
                    {": "}
                    {formatDateTime(exception.startAt, intlLocale, clinic.timeZone)} →{" "}
                    {formatDateTime(exception.endAt, intlLocale, clinic.timeZone)}
                  </span>
                  <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
                    {t("remove")}
                  </SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
        <ActionForm
          action={addExceptionAction}
          hidden={{ clinicSlug: slug }}
          className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <input type="hidden" name="doctorId" value={doctor.id} />
          <h4 className="text-lg font-semibold text-navy">{t("addException")}</h4>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormSelect
              name="kind"
              label={t("kind")}
              options={(["time_off", "holiday", "blocked"] as const).map((kind) => ({
                value: kind,
                label: t(`kinds.${kind}`),
              }))}
            />
            <FormInput name="start" label={t("start")} type="datetime-local" required />
            <FormInput name="end" label={t("end")} type="datetime-local" required />
          </div>
          <SubmitButton>{t("addExceptionSubmit")}</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}
