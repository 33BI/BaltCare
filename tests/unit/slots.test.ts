import { describe, expect, it } from "vitest";
import { bookingPolicy, isWithinFreeChangeWindow } from "@/features/booking/policy";
import {
  generateSlots,
  minutesFromTime,
  type AvailabilityRuleInput,
  type SlotRequest,
} from "@/features/booking/slots";
import { canTransition, isActiveStatus } from "@/features/booking/status";

const weekdays = [1, 2, 3, 4, 5];

function weekdayRules(startMinute: number, endMinute: number): AvailabilityRuleInput[] {
  return weekdays.map((weekday) => ({
    weekday,
    startMinute,
    endMinute,
    effectiveFrom: "2020-01-01",
    effectiveTo: null,
  }));
}

function request(overrides: Partial<SlotRequest> = {}): SlotRequest {
  return {
    rules: weekdayRules(9 * 60, 12 * 60),
    exceptions: [],
    booked: [],
    durationMinutes: 30,
    timeZone: "Europe/Riga",
    fromDate: { year: 2026, month: 1, day: 12 },
    dayCount: 1,
    now: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

function starts(slots: ReturnType<typeof generateSlots>): string[] {
  return slots.map((slot) => slot.startsAt.toISOString());
}

describe("generateSlots", () => {
  it("fills a rule window with back-to-back slots in clinic time", () => {
    const slots = generateSlots(request());

    expect(starts(slots)).toEqual([
      "2026-01-12T07:00:00.000Z",
      "2026-01-12T07:30:00.000Z",
      "2026-01-12T08:00:00.000Z",
      "2026-01-12T08:30:00.000Z",
      "2026-01-12T09:00:00.000Z",
      "2026-01-12T09:30:00.000Z",
    ]);
    expect(slots[0]?.endsAt.toISOString()).toBe("2026-01-12T07:30:00.000Z");
  });

  it("does not generate a slot that would overrun the rule window", () => {
    const slots = generateSlots(request({ durationMinutes: 45 }));
    expect(slots).toHaveLength(4);
    expect(slots.at(-1)?.endsAt.toISOString()).toBe("2026-01-12T10:00:00.000Z");
  });

  it("skips days without a matching weekday rule", () => {
    const slots = generateSlots(
      request({ fromDate: { year: 2026, month: 1, day: 10 }, dayCount: 2 }),
    );
    expect(slots).toHaveLength(0);
  });

  it("honors effective date ranges", () => {
    const rules: AvailabilityRuleInput[] = [
      {
        weekday: 1,
        startMinute: 540,
        endMinute: 600,
        effectiveFrom: "2026-01-19",
        effectiveTo: "2026-01-19",
      },
    ];
    expect(generateSlots(request({ rules, dayCount: 1 }))).toHaveLength(0);
    expect(
      generateSlots(request({ rules, fromDate: { year: 2026, month: 1, day: 19 } })),
    ).toHaveLength(2);
    expect(
      generateSlots(request({ rules, fromDate: { year: 2026, month: 1, day: 26 } })),
    ).toHaveLength(0);
  });

  it("merges several rules on the same day and sorts the result", () => {
    const rules = [...weekdayRules(13 * 60, 14 * 60), ...weekdayRules(9 * 60, 10 * 60)];
    const slots = generateSlots(request({ rules }));
    expect(starts(slots)).toEqual([
      "2026-01-12T07:00:00.000Z",
      "2026-01-12T07:30:00.000Z",
      "2026-01-12T11:00:00.000Z",
      "2026-01-12T11:30:00.000Z",
    ]);
  });

  it("removes slots overlapping existing bookings, even partially", () => {
    const booked = [
      { start: new Date("2026-01-12T07:15:00Z"), end: new Date("2026-01-12T07:45:00Z") },
    ];
    const slots = generateSlots(request({ booked }));
    expect(starts(slots)).not.toContain("2026-01-12T07:00:00.000Z");
    expect(starts(slots)).not.toContain("2026-01-12T07:30:00.000Z");
    expect(slots).toHaveLength(4);
  });

  it("allows a slot that starts exactly when a booking ends", () => {
    const booked = [
      { start: new Date("2026-01-12T07:00:00Z"), end: new Date("2026-01-12T07:30:00Z") },
    ];
    expect(starts(generateSlots(request({ booked })))[0]).toBe("2026-01-12T07:30:00.000Z");
  });

  it("removes slots blocked by exceptions", () => {
    const exceptions = [
      { start: new Date("2026-01-12T07:00:00Z"), end: new Date("2026-01-12T09:00:00Z") },
    ];
    expect(starts(generateSlots(request({ exceptions })))).toEqual([
      "2026-01-12T09:00:00.000Z",
      "2026-01-12T09:30:00.000Z",
    ]);
  });

  it("enforces minimum booking notice", () => {
    const now = new Date("2026-01-12T06:00:00Z");
    const slots = generateSlots(request({ now, minNoticeMinutes: 120 }));
    expect(starts(slots)[0]).toBe("2026-01-12T08:00:00.000Z");
  });

  it("enforces the maximum advance window", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const slots = generateSlots(
      request({ now, maxAdvanceDays: 5, fromDate: { year: 2026, month: 1, day: 5 }, dayCount: 14 }),
    );
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => slot.startsAt <= new Date("2026-01-06T00:00:00Z"))).toBe(true);
  });

  it("generates across several days", () => {
    const slots = generateSlots(request({ dayCount: 7 }));
    expect(slots).toHaveLength(5 * 6);
  });
});

describe("generateSlots around clock changes", () => {
  const overnight = weekdayRules(0, 6 * 60).concat(
    [6, 7].map((weekday) => ({
      weekday,
      startMinute: 0,
      endMinute: 6 * 60,
      effectiveFrom: "2020-01-01",
      effectiveTo: null,
    })),
  );

  it("drops the local hour that does not exist in spring", () => {
    const slots = generateSlots(
      request({
        rules: overnight,
        fromDate: { year: 2026, month: 3, day: 29 },
        now: new Date("2026-03-20T00:00:00Z"),
      }),
    );
    expect(slots).toHaveLength(10);
    expect(starts(slots)).not.toContain("2026-03-29T00:30:00.001Z");
    const local = slots.map((slot) =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Riga",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(slot.startsAt),
    );
    expect(local).not.toContain("03:00");
    expect(local).not.toContain("03:30");
    expect(local).toContain("04:00");
  });

  it("never offers the same instant twice when the hour repeats in autumn", () => {
    const slots = generateSlots(
      request({
        rules: overnight,
        fromDate: { year: 2026, month: 10, day: 25 },
        now: new Date("2026-10-15T00:00:00Z"),
      }),
    );
    expect(new Set(starts(slots)).size).toBe(slots.length);
    expect(slots).toHaveLength(12);
  });

  it("keeps the same local opening time on both sides of the change", () => {
    const winter = generateSlots(
      request({
        fromDate: { year: 2026, month: 3, day: 27 },
        now: new Date("2026-03-20T00:00:00Z"),
      }),
    );
    const summer = generateSlots(
      request({
        fromDate: { year: 2026, month: 3, day: 30 },
        now: new Date("2026-03-20T00:00:00Z"),
      }),
    );
    expect(winter[0]?.startsAt.toISOString()).toBe("2026-03-27T07:00:00.000Z");
    expect(summer[0]?.startsAt.toISOString()).toBe("2026-03-30T06:00:00.000Z");
  });
});

describe("minutesFromTime", () => {
  it("parses database time values", () => {
    expect(minutesFromTime("09:30:00")).toBe(570);
    expect(minutesFromTime("00:00")).toBe(0);
  });
});

describe("booking policy and status rules", () => {
  const now = new Date("2026-01-12T10:00:00Z");

  it("allows changes up to the cancellation window and not after", () => {
    expect(isWithinFreeChangeWindow(new Date("2026-01-13T10:00:00Z"), now)).toBe(true);
    expect(isWithinFreeChangeWindow(new Date("2026-01-13T09:59:00Z"), now)).toBe(false);
    expect(isWithinFreeChangeWindow(new Date("2026-01-12T09:00:00Z"), now)).toBe(false);
    expect(bookingPolicy.cancellationWindowHours).toBe(24);
  });

  it("allows only defined status transitions", () => {
    expect(canTransition("pending", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "cancelled")).toBe(true);
    expect(canTransition("confirmed", "completed")).toBe(true);
    expect(canTransition("confirmed", "no_show")).toBe(true);
    expect(canTransition("cancelled", "confirmed")).toBe(false);
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("no_show", "confirmed")).toBe(false);
    expect(canTransition("pending", "completed")).toBe(false);
  });

  it("treats pending and confirmed as active", () => {
    expect(isActiveStatus("pending")).toBe(true);
    expect(isActiveStatus("confirmed")).toBe(true);
    expect(isActiveStatus("cancelled")).toBe(false);
  });
});
