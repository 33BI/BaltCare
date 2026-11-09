import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { formatTime } from "@/features/booking/format";
import { listAppointments } from "@/features/booking/booking-service";
import { localDateOf, formatDateKey } from "@/features/booking/time-zone";
import {
  buildMonthGrid,
  formatMonthParam,
  parseMonthParam,
  shiftMonth,
} from "@/features/calendar/month-grid";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";
import { requirePatient } from "@/server/auth/session";

type CalendarPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ month?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<CalendarPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Account.nav" });
  return { title: t("calendar"), robots: { index: false } };
}

export default async function PatientCalendarPage({ params, searchParams }: CalendarPageProps) {
  const locale = await resolveLocale(params);
  const user = await requirePatient(locale);
  const query = await searchParams;
  const rawMonth = Array.isArray(query.month) ? query.month[0] : query.month;

  const now = new Date();
  const today = localDateOf(now, "Europe/Riga");
  const month = parseMonthParam(rawMonth, { year: today.year, month: today.month });
  const [t, { upcoming, past }] = await Promise.all([
    getTranslations("Calendar"),
    listAppointments(user.id),
  ]);

  const weeks = buildMonthGrid(month, [...upcoming, ...past]);
  const todayKey = formatDateKey(today);
  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(
    new Date(Date.UTC(month.year, month.month - 1, 15)),
  );
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(2030, 0, 7 + index));
    return {
      short: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(date),
      long: new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(date),
    };
  });
  const hasAny = weeks.some((week) => week.some((day) => day.inMonth && day.items.length > 0));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
        <nav aria-label={t("monthNavigation")} className="flex items-center gap-2">
          <Link
            href={`/account/calendar?month=${formatMonthParam(previous)}`}
            aria-label={t("previous")}
            className="press inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-card hover:bg-mint"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </Link>
          <Link
            href={`/account/calendar?month=${formatMonthParam({ year: today.year, month: today.month })}`}
            className="press inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold text-navy shadow-card hover:bg-mint"
          >
            {t("thisMonth")}
          </Link>
          <Link
            href={`/account/calendar?month=${formatMonthParam(next)}`}
            aria-label={t("next")}
            className="press inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-card hover:bg-mint"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </Link>
        </nav>
      </div>
      <p className="max-w-xl text-ink-muted">{t("text")}</p>

      <div className="overflow-x-auto rounded-card border border-line bg-surface shadow-card">
        <table className="w-full min-w-[44rem] table-fixed border-collapse">
          <caption className="border-b border-line p-4 text-left text-xl font-semibold text-navy capitalize">
            {title}
          </caption>
          <thead>
            <tr>
              {weekdays.map((weekday) => (
                <th
                  key={weekday.long}
                  scope="col"
                  abbr={weekday.long}
                  className="border-b border-line bg-sky p-2 text-xs font-semibold tracking-wide text-ink-muted uppercase"
                >
                  {weekday.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week[0]?.dateKey}>
                {week.map((day) => (
                  <td
                    key={day.dateKey}
                    className={cn(
                      "h-28 border-r border-b border-line p-1.5 align-top last:border-r-0",
                      day.inMonth ? "" : "bg-sky/70 text-ink-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "mb-1 inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold",
                        day.dateKey === todayKey ? "bg-brand text-white" : "text-ink",
                      )}
                    >
                      {day.day}
                    </span>
                    <ul className="space-y-1">
                      {day.items.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/account/appointments/${item.id}`}
                            className={cn(
                              "block truncate rounded-md px-1.5 py-1 text-xs font-semibold transition-colors",
                              item.status === "cancelled"
                                ? "bg-sky text-ink-muted line-through"
                                : "bg-mint text-navy hover:bg-accent hover:text-white",
                            )}
                          >
                            {formatTime(item.startsAt, locale, item.timeZone)}{" "}
                            {item.doctor.displayName}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasAny ? null : <p className="text-ink-muted">{t("empty")}</p>}
    </>
  );
}
