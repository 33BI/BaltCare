import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { first, parseDateParam } from "@/features/booking/params";
import {
  addDays,
  formatDateKey,
  localDateOf,
  parseDateKey,
  type LocalDate,
} from "@/features/booking/time-zone";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { listClinicAppointments } from "@/features/clinic-admin/appointments-repository";
import { ClinicAppointmentCard } from "@/features/clinic-admin/components/clinic-appointment-card";
import { dayRange, formatDayHeading } from "@/features/clinic-admin/dates";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

type CalendarProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<CalendarProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("calendar"), robots: { index: false } };
}

export default async function ClinicCalendarPage({ params, searchParams }: CalendarProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const query = await searchParams;
  const view = first(query["view"]) === "week" ? "week" : "day";
  const now = new Date();
  const todayKey = formatDateKey(localDateOf(now, clinic.timeZone));
  const dateKey = parseDateParam(first(query["date"])) ?? todayKey;
  const anchor: LocalDate = parseDateKey(dateKey) ?? localDateOf(now, clinic.timeZone);
  const dayCount = view === "week" ? 7 : 1;
  const days = Array.from({ length: dayCount }, (_, index) => addDays(anchor, index));
  const range = {
    from: dayRange(anchor, clinic.timeZone).from,
    to: dayRange(days[dayCount - 1] ?? anchor, clinic.timeZone).to,
  };

  const [t, appointments] = await Promise.all([
    getTranslations("ClinicAdmin.calendar"),
    listClinicAppointments(clinic.clinicId, range),
  ]);
  const step = dayCount;
  const base = `/clinic/${slug}/calendar?view=${view}`;
  const links = [
    { href: `${base}&date=${formatDateKey(addDays(anchor, -step))}`, label: t("previous") },
    { href: `${base}&date=${todayKey}`, label: t("today") },
    { href: `${base}&date=${formatDateKey(addDays(anchor, step))}`, label: t("next") },
  ];

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label={t("viewLabel")}>
          <ul className="flex gap-2">
            {(["day", "week"] as const).map((option) => (
              <li key={option}>
                <Link
                  href={`/clinic/${slug}/calendar?view=${option}&date=${dateKey}`}
                  aria-current={view === option ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold",
                    view === option
                      ? "border-navy bg-brand text-white"
                      : "border-line bg-surface text-navy hover:bg-mint",
                  )}
                >
                  {t(option)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("rangeLabel")}>
          <ul className="flex gap-2">
            {links.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-control border border-line bg-surface px-4 text-sm font-semibold text-navy hover:bg-mint"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={cn("grid gap-4", view === "week" && "xl:grid-cols-7")}>
        {days.map((day) => {
          const bounds = dayRange(day, clinic.timeZone);
          const dayAppointments = appointments.filter(
            (appointment) =>
              appointment.startsAt >= bounds.from && appointment.startsAt < bounds.to,
          );
          const headingId = `day-${formatDateKey(day)}`;
          return (
            <section
              key={formatDateKey(day)}
              aria-labelledby={headingId}
              className="min-w-0 space-y-2"
            >
              <h3 id={headingId} className="text-lg font-semibold text-navy">
                {formatDayHeading(day, locale)}
              </h3>
              {dayAppointments.length === 0 ? (
                <p className="text-sm text-ink-muted">{t("empty")}</p>
              ) : (
                <ul className="space-y-2">
                  {dayAppointments.map((appointment) => (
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
          );
        })}
      </div>
    </>
  );
}
