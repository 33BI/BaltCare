import {
  addDays,
  formatDateKey,
  isoWeekday,
  localDateOf,
  type LocalDate,
} from "@/features/booking/time-zone";

export type CalendarItem = {
  id: string;
  startsAt: Date;
  timeZone: string;
};

export type MonthDay<Item extends CalendarItem> = {
  dateKey: string;
  day: number;
  inMonth: boolean;
  items: Item[];
};

export type MonthRef = { year: number; month: number };

export function parseMonthParam(value: string | undefined, fallback: MonthRef): MonthRef {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value ?? "");
  if (!match) {
    return fallback;
  }
  const year = Number(match[1]);
  if (year < 2000 || year > 2100) {
    return fallback;
  }
  return { year, month: Number(match[2]) };
}

export function formatMonthParam(ref: MonthRef): string {
  return `${ref.year}-${String(ref.month).padStart(2, "0")}`;
}

export function shiftMonth(ref: MonthRef, delta: number): MonthRef {
  const index = ref.year * 12 + (ref.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function buildMonthGrid<Item extends CalendarItem>(
  ref: MonthRef,
  items: Item[],
): MonthDay<Item>[][] {
  const first: LocalDate = { year: ref.year, month: ref.month, day: 1 };
  const gridStart = addDays(first, -(isoWeekday(first) - 1));
  const byDay = new Map<string, Item[]>();
  for (const item of items) {
    const key = formatDateKey(localDateOf(item.startsAt, item.timeZone));
    byDay.set(key, [...(byDay.get(key) ?? []), item]);
  }

  const weeks: MonthDay<Item>[][] = [];
  let cursor = gridStart;
  for (let week = 0; week < 6; week += 1) {
    const row: MonthDay<Item>[] = [];
    for (let day = 0; day < 7; day += 1) {
      const key = formatDateKey(cursor);
      row.push({
        dateKey: key,
        day: cursor.day,
        inMonth: cursor.month === ref.month,
        items: (byDay.get(key) ?? []).sort(
          (left, right) => left.startsAt.getTime() - right.startsAt.getTime(),
        ),
      });
      cursor = addDays(cursor, 1);
    }
    weeks.push(row);
    if (cursor.month !== ref.month && week >= 3) {
      break;
    }
  }
  return weeks;
}
