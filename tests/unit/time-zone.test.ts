import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDateKey,
  isoWeekday,
  localDateOf,
  localMinuteOfDay,
  localToUtc,
  offsetMinutesAt,
  parseDateKey,
} from "@/features/booking/time-zone";

const riga = "Europe/Riga";

describe("offsetMinutesAt", () => {
  it("returns winter and summer offsets for each Baltic zone", () => {
    const winter = new Date("2026-01-15T12:00:00Z");
    const summer = new Date("2026-07-15T12:00:00Z");

    for (const zone of ["Europe/Riga", "Europe/Vilnius", "Europe/Tallinn"]) {
      expect(offsetMinutesAt(winter, zone)).toBe(120);
      expect(offsetMinutesAt(summer, zone)).toBe(180);
    }
  });
});

describe("localToUtc", () => {
  it("converts local times using the offset in force on that date", () => {
    expect(localToUtc({ year: 2026, month: 1, day: 15 }, 9 * 60, riga)?.toISOString()).toBe(
      "2026-01-15T07:00:00.000Z",
    );
    expect(localToUtc({ year: 2026, month: 7, day: 15 }, 9 * 60, riga)?.toISOString()).toBe(
      "2026-07-15T06:00:00.000Z",
    );
  });

  it("returns null for times skipped by the spring clock change", () => {
    const day = { year: 2026, month: 3, day: 29 };
    expect(localToUtc(day, 3 * 60 + 30, riga)).toBeNull();
    expect(localToUtc(day, 3 * 60, riga)).toBeNull();
    expect(localToUtc(day, 2 * 60 + 30, riga)?.toISOString()).toBe("2026-03-29T00:30:00.000Z");
    expect(localToUtc(day, 4 * 60, riga)?.toISOString()).toBe("2026-03-29T01:00:00.000Z");
  });

  it("picks the earlier instant for times repeated by the autumn clock change", () => {
    const day = { year: 2026, month: 10, day: 25 };
    expect(localToUtc(day, 3 * 60 + 30, riga)?.toISOString()).toBe("2026-10-25T00:30:00.000Z");
    expect(localToUtc(day, 5 * 60, riga)?.toISOString()).toBe("2026-10-25T03:00:00.000Z");
  });

  it("round-trips through the local calendar", () => {
    const instant = localToUtc({ year: 2026, month: 12, day: 31 }, 23 * 60 + 30, riga);
    expect(instant).not.toBeNull();
    expect(localDateOf(instant as Date, riga)).toEqual({ year: 2026, month: 12, day: 31 });
    expect(localMinuteOfDay(instant as Date, riga)).toBe(23 * 60 + 30);
  });

  it("handles the date line differences between zones", () => {
    const day = { year: 2026, month: 6, day: 1 };
    expect(localToUtc(day, 0, "Europe/Tallinn")?.toISOString()).toBe("2026-05-31T21:00:00.000Z");
  });
});

describe("calendar helpers", () => {
  it("adds days across month and year boundaries", () => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(addDays({ year: 2028, month: 2, day: 28 }, 1)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
  });

  it("computes ISO weekdays with Monday as 1 and Sunday as 7", () => {
    expect(isoWeekday({ year: 2026, month: 11, day: 9 })).toBe(1);
    expect(isoWeekday({ year: 2026, month: 11, day: 15 })).toBe(7);
  });

  it("parses and formats date keys strictly", () => {
    expect(parseDateKey("2026-02-28")).toEqual({ year: 2026, month: 2, day: 28 });
    expect(parseDateKey("2026-02-30")).toBeNull();
    expect(parseDateKey("2026-2-3")).toBeNull();
    expect(parseDateKey("tomorrow")).toBeNull();
    expect(formatDateKey({ year: 2026, month: 3, day: 5 })).toBe("2026-03-05");
  });
});
