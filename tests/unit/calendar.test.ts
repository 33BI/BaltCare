import { describe, expect, it } from "vitest";
import {
  buildIcs,
  escapeIcsText,
  foldIcsLine,
  formatIcsDate,
  googleCalendarUrl,
  googleMapsDirectionsUrl,
  type CalendarEvent,
} from "@/lib/calendar";
import {
  buildMonthGrid,
  formatMonthParam,
  parseMonthParam,
  shiftMonth,
} from "@/features/calendar/month-grid";

const event: CalendarEvent = {
  uid: "abc-123@baltcare",
  title: "Appointment with Dr. Anna Ozola",
  description: "Demo Clinic Riga, Demo iela 1",
  location: "Demo iela 1, Riga",
  startsAt: new Date("2030-03-05T08:30:00Z"),
  endsAt: new Date("2030-03-05T09:00:00Z"),
  url: "https://example.com/en/account/appointments/abc",
};

describe("iCalendar output", () => {
  it("formats UTC dates", () => {
    expect(formatIcsDate(event.startsAt)).toBe("20300305T083000Z");
  });

  it("escapes reserved characters", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });

  it("folds long lines at 75 octets and never splits a character", () => {
    const folded = foldIcsLine(`DESCRIPTION:${"ā".repeat(60)}`);
    for (const segment of folded.split("\r\n")) {
      expect(new TextEncoder().encode(segment).length).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, "")).toBe(`DESCRIPTION:${"ā".repeat(60)}`);
  });

  it("builds a valid single-event calendar with CRLF endings and a reminder", () => {
    const ics = buildIcs(event, new Date("2030-03-01T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20300305T083000Z");
    expect(ics).toContain("DTEND:20300305T090000Z");
    expect(ics).toContain("UID:abc-123@baltcare");
    expect(ics).toContain("TRIGGER:-PT1H");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).not.toMatch(/[^\r]\n/);
  });
});

describe("Google links", () => {
  it("builds a calendar template link carrying the time range", () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("dates")).toBe("20300305T083000Z/20300305T090000Z");
    expect(url.searchParams.get("text")).toBe(event.title);
  });

  it("builds a directions link that encodes the destination", () => {
    const url = new URL(googleMapsDirectionsUrl("Demo iela 1, Rīga"));
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("destination")).toBe("Demo iela 1, Rīga");
  });
});

describe("month grid", () => {
  const items = [
    { id: "a", startsAt: new Date("2030-03-05T08:30:00Z"), timeZone: "Europe/Riga" },
    { id: "b", startsAt: new Date("2030-03-05T07:00:00Z"), timeZone: "Europe/Riga" },
    { id: "c", startsAt: new Date("2030-03-31T22:30:00Z"), timeZone: "Europe/Riga" },
  ];

  it("starts weeks on Monday and covers the whole month", () => {
    const weeks = buildMonthGrid({ year: 2030, month: 3 }, items);
    expect(weeks[0]?.[0]?.dateKey).toBe("2030-02-25");
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    const days = weeks.flat().filter((day) => day.inMonth);
    expect(days).toHaveLength(31);
  });

  it("places appointments on their clinic-local day, sorted by time", () => {
    const weeks = buildMonthGrid({ year: 2030, month: 3 }, items);
    const days = weeks.flat();
    expect(days.find((day) => day.dateKey === "2030-03-05")?.items.map((item) => item.id)).toEqual([
      "b",
      "a",
    ]);
    const april = buildMonthGrid({ year: 2030, month: 4 }, items).flat();
    expect(april.find((day) => day.dateKey === "2030-04-01")?.items.map((item) => item.id)).toEqual(
      ["c"],
    );
  });

  it("parses, formats and shifts month parameters safely", () => {
    const fallback = { year: 2030, month: 3 };
    expect(parseMonthParam("2031-12", fallback)).toEqual({ year: 2031, month: 12 });
    expect(parseMonthParam("2031-13", fallback)).toEqual(fallback);
    expect(parseMonthParam("garbage", fallback)).toEqual(fallback);
    expect(parseMonthParam(undefined, fallback)).toEqual(fallback);
    expect(formatMonthParam({ year: 2030, month: 3 })).toBe("2030-03");
    expect(shiftMonth({ year: 2030, month: 12 }, 1)).toEqual({ year: 2031, month: 1 });
    expect(shiftMonth({ year: 2030, month: 1 }, -1)).toEqual({ year: 2029, month: 12 });
  });
});
