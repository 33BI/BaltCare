import { bookingPolicy } from "./policy";
import { addDays, formatDateKey, isoWeekday, localToUtc, type LocalDate } from "./time-zone";

export type AvailabilityRuleInput = {
  weekday: number;
  startMinute: number;
  endMinute: number;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type TimeRange = { start: Date; end: Date };

export type Slot = { startsAt: Date; endsAt: Date };

export type SlotRequest = {
  rules: readonly AvailabilityRuleInput[];
  exceptions: readonly TimeRange[];
  booked: readonly TimeRange[];
  durationMinutes: number;
  timeZone: string;
  fromDate: LocalDate;
  dayCount: number;
  now: Date;
  minNoticeMinutes?: number;
  maxAdvanceDays?: number;
};

const minuteInMilliseconds = 60_000;

export function minutesFromTime(value: string): number {
  const [hours, minutes] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

function overlaps(first: TimeRange, second: TimeRange): boolean {
  return first.start < second.end && second.start < first.end;
}

function ruleAppliesOn(rule: AvailabilityRuleInput, dateKey: string, weekday: number): boolean {
  return (
    rule.weekday === weekday &&
    rule.effectiveFrom <= dateKey &&
    (rule.effectiveTo === null || dateKey <= rule.effectiveTo)
  );
}

export function generateSlots(request: SlotRequest): Slot[] {
  const earliest =
    request.now.getTime() +
    (request.minNoticeMinutes ?? bookingPolicy.minNoticeMinutes) * minuteInMilliseconds;
  const latest =
    request.now.getTime() + (request.maxAdvanceDays ?? bookingPolicy.maxAdvanceDays) * 86_400_000;
  const durationMilliseconds = request.durationMinutes * minuteInMilliseconds;
  const slotsByStart = new Map<number, Slot>();

  for (let offset = 0; offset < request.dayCount; offset += 1) {
    const date = addDays(request.fromDate, offset);
    const dateKey = formatDateKey(date);
    const weekday = isoWeekday(date);

    for (const rule of request.rules) {
      if (!ruleAppliesOn(rule, dateKey, weekday)) {
        continue;
      }
      for (
        let startMinute = rule.startMinute;
        startMinute + request.durationMinutes <= rule.endMinute;
        startMinute += request.durationMinutes
      ) {
        const startsAt = localToUtc(date, startMinute, request.timeZone);
        if (!startsAt) {
          continue;
        }
        const candidate: TimeRange = {
          start: startsAt,
          end: new Date(startsAt.getTime() + durationMilliseconds),
        };
        const isBookable =
          candidate.start.getTime() >= earliest &&
          candidate.start.getTime() <= latest &&
          !request.exceptions.some((exception) => overlaps(candidate, exception)) &&
          !request.booked.some((booking) => overlaps(candidate, booking));
        if (isBookable) {
          slotsByStart.set(candidate.start.getTime(), {
            startsAt: candidate.start,
            endsAt: candidate.end,
          });
        }
      }
    }
  }

  return [...slotsByStart.values()].sort(
    (first, second) => first.startsAt.getTime() - second.startsAt.getTime(),
  );
}
