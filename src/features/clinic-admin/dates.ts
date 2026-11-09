import { addDays, localToUtc, type LocalDate } from "@/features/booking/time-zone";

export function dayRange(date: LocalDate, timeZone: string): { from: Date; to: Date } {
  const fallback = (value: LocalDate) => new Date(Date.UTC(value.year, value.month - 1, value.day));
  return {
    from: localToUtc(date, 0, timeZone) ?? fallback(date),
    to: localToUtc(addDays(date, 1), 0, timeZone) ?? fallback(addDays(date, 1)),
  };
}

export function weekdayLabel(isoWeekday: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 0, 4 + isoWeekday)),
  );
}

export function formatDayHeading(date: LocalDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(date.year, date.month - 1, date.day)));
}
