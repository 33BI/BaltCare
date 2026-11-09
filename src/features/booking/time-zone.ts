export type LocalDate = { year: number; month: number; day: number };

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = formatters.get(timeZone);
  if (cached) {
    return cached;
  }
  const created = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  formatters.set(timeZone, created);
  return created;
}

function partsAt(instant: Date, timeZone: string): Record<string, number> {
  const entries = formatterFor(timeZone)
    .formatToParts(instant)
    .filter((part) => part.type !== "literal")
    .map((part) => [part.type, Number(part.value)] as const);
  return Object.fromEntries(entries);
}

export function offsetMinutesAt(instant: Date, timeZone: string): number {
  const parts = partsAt(instant, timeZone);
  const localAsUtc = Date.UTC(
    parts["year"] ?? 0,
    (parts["month"] ?? 1) - 1,
    parts["day"] ?? 1,
    parts["hour"] ?? 0,
    parts["minute"] ?? 0,
    parts["second"] ?? 0,
  );
  const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000;
  return Math.round((localAsUtc - wholeSeconds) / 60_000);
}

export function localDateOf(instant: Date, timeZone: string): LocalDate {
  const parts = partsAt(instant, timeZone);
  return { year: parts["year"] ?? 0, month: parts["month"] ?? 1, day: parts["day"] ?? 1 };
}

export function localMinuteOfDay(instant: Date, timeZone: string): number {
  const parts = partsAt(instant, timeZone);
  return (parts["hour"] ?? 0) * 60 + (parts["minute"] ?? 0);
}

export function localToUtc(date: LocalDate, minuteOfDay: number, timeZone: string): Date | null {
  const naive = Date.UTC(date.year, date.month - 1, date.day, 0, minuteOfDay);
  const dayInMilliseconds = 86_400_000;
  const candidateOffsets = new Set([
    offsetMinutesAt(new Date(naive - dayInMilliseconds), timeZone),
    offsetMinutesAt(new Date(naive + dayInMilliseconds), timeZone),
  ]);

  const valid = [...candidateOffsets]
    .map((offset) => ({ offset, instant: new Date(naive - offset * 60_000) }))
    .filter(({ offset, instant }) => offsetMinutesAt(instant, timeZone) === offset)
    .map(({ instant }) => instant)
    .sort((first, second) => first.getTime() - second.getTime());

  return valid[0] ?? null;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const shifted = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function isoWeekday(date: LocalDate): number {
  const weekday = new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}

export function formatDateKey(date: LocalDate): string {
  const month = String(date.month).padStart(2, "0");
  const day = String(date.day).padStart(2, "0");
  return `${date.year}-${month}-${day}`;
}

const dateKeyPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDateKey(value: string): LocalDate | null {
  const match = dateKeyPattern.exec(value);
  if (!match) {
    return null;
  }
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  const roundTrip = addDays(date, 0);
  return roundTrip.year === date.year &&
    roundTrip.month === date.month &&
    roundTrip.day === date.day
    ? date
    : null;
}

export function compareDates(first: LocalDate, second: LocalDate): number {
  return formatDateKey(first).localeCompare(formatDateKey(second));
}

const dateTimePattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/;
const timeOfDayPattern = /^(\d{2}):(\d{2})$/;

export function parseTimeOfDay(value: string): number | null {
  const match = timeOfDayPattern.exec(value);
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function parseLocalDateTime(value: string): { date: LocalDate; minuteOfDay: number } | null {
  const match = dateTimePattern.exec(value);
  const date = match?.[1] ? parseDateKey(match[1]) : null;
  const minuteOfDay = match ? parseTimeOfDay(`${match[2]}:${match[3]}`) : null;
  return date && minuteOfDay !== null ? { date, minuteOfDay } : null;
}

export function formatMinutes(minuteOfDay: number): string {
  const hours = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
  const minutes = String(minuteOfDay % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}
