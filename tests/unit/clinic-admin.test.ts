import { describe, expect, it } from "vitest";
import { canRecordOutcome } from "@/features/booking/status";
import { formatMinutes, parseLocalDateTime, parseTimeOfDay } from "@/features/booking/time-zone";
import { clinicCodes } from "@/features/clinic-admin/action-state";
import { dayRange, weekdayLabel } from "@/features/clinic-admin/dates";
import {
  doctorSchema,
  exceptionSchema,
  parseEuroToCents,
  parseForm,
  profileSchema,
  ruleSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  statusSchema,
} from "@/features/clinic-admin/schemas";
import { slugify } from "@/lib/slug";
import en from "../../messages/en.json";
import et from "../../messages/et.json";
import lt from "../../messages/lt.json";
import lv from "../../messages/lv.json";

const id = "6f1c8c3e-1a5b-4d57-9a0e-2d6f9b1c7e11";

describe("parseEuroToCents", () => {
  it("parses euros with optional cents without floating point", () => {
    expect(parseEuroToCents("45")).toBe(4500);
    expect(parseEuroToCents("45.5")).toBe(4550);
    expect(parseEuroToCents("45,50")).toBe(4550);
    expect(parseEuroToCents("0.29")).toBe(29);
    expect(parseEuroToCents("19.99")).toBe(1999);
    expect(parseEuroToCents(" 7 ")).toBe(700);
  });

  it("rejects malformed amounts", () => {
    for (const value of ["", "abc", "-5", "4.999", "1e3", "45 €", "12345", "4,5,6"]) {
      expect(parseEuroToCents(value)).toBeNull();
    }
  });
});

describe("local time parsing", () => {
  it("parses times of day and local date times", () => {
    expect(parseTimeOfDay("09:30")).toBe(570);
    expect(parseTimeOfDay("24:00")).toBeNull();
    expect(parseTimeOfDay("9:30")).toBeNull();
    expect(parseLocalDateTime("2026-03-29T04:00")).toEqual({
      date: { year: 2026, month: 3, day: 29 },
      minuteOfDay: 240,
    });
    expect(parseLocalDateTime("2026-02-30T10:00")).toBeNull();
    expect(parseLocalDateTime("2026-03-29 04:00")).toBeNull();
    expect(formatMinutes(570)).toBe("09:30");
  });

  it("computes day ranges across a clock change", () => {
    const range = dayRange({ year: 2026, month: 3, day: 29 }, "Europe/Riga");
    expect(range.from.toISOString()).toBe("2026-03-28T22:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-03-29T21:00:00.000Z");
  });

  it("labels weekdays in the viewer language", () => {
    expect(weekdayLabel(1, "en")).toBe("Monday");
    expect(weekdayLabel(7, "en")).toBe("Sunday");
    expect(weekdayLabel(1, "lv").toLowerCase()).toBe("pirmdiena");
  });
});

describe("slugify and outcome rules", () => {
  it("builds ascii slugs from Baltic names", () => {
    expect(slugify("Dr. Šķirņu Ķirsis")).toBe("dr-skirnu-kirsis");
    expect(slugify("  Mägi & Õunapuu  ")).toBe("magi-ounapuu");
    expect(slugify("***")).toBe("");
  });

  it("allows outcomes only once the appointment has started", () => {
    const now = new Date("2026-05-01T10:00:00Z");
    expect(canRecordOutcome(new Date("2026-05-01T09:59:00Z"), now)).toBe(true);
    expect(canRecordOutcome(new Date("2026-05-01T10:00:00Z"), now)).toBe(true);
    expect(canRecordOutcome(new Date("2026-05-01T10:01:00Z"), now)).toBe(false);
  });
});

describe("doctor schema", () => {
  const valid = {
    displayName: "Dr. Anna Test",
    professionalTitle: "Dermatologist",
    yearsOfExperience: "12",
    biography: "",
    specialtyIds: [id],
    languages: ["lv", "en"],
  };

  it("accepts valid input and normalizes optional years", () => {
    const parsed = parseForm(doctorSchema, valid);
    expect(parsed.ok && parsed.data.yearsOfExperience).toBe(12);
    const empty = parseForm(doctorSchema, { ...valid, yearsOfExperience: "" });
    expect(empty.ok && empty.data.yearsOfExperience).toBeNull();
  });

  it("reports a localizable code per invalid field", () => {
    const parsed = parseForm(doctorSchema, {
      displayName: "A",
      professionalTitle: "",
      yearsOfExperience: "99",
      biography: "x".repeat(2001),
      specialtyIds: [],
      languages: ["de"],
    });
    expect(parsed).toEqual({
      ok: false,
      fields: {
        displayName: "nameLength",
        professionalTitle: "titleLength",
        yearsOfExperience: "yearsInvalid",
        biography: "biographyLong",
        specialtyIds: "specialtyRequired",
        languages: "invalid",
      },
    });
  });
});

describe("service schemas", () => {
  const valid = {
    doctorId: id,
    specialtyId: id,
    name: "Consultation",
    durationMinutes: "30",
    price: "45,50",
    consultationType: "video",
  };

  it("converts price to cents and duration to a number", () => {
    const parsed = parseForm(serviceCreateSchema, valid);
    expect(parsed.ok && parsed.data.price).toBe(4550);
    expect(parsed.ok && parsed.data.durationMinutes).toBe(30);
  });

  it("rejects bad prices, durations and consultation types", () => {
    const parsed = parseForm(serviceCreateSchema, {
      ...valid,
      price: "free",
      durationMinutes: "2",
      consultationType: "phone",
    });
    expect(parsed).toEqual({
      ok: false,
      fields: {
        price: "priceInvalid",
        durationMinutes: "durationInvalid",
        consultationType: "selectionInvalid",
      },
    });
  });

  it("requires a boolean flag when updating", () => {
    expect(parseForm(serviceUpdateSchema, { ...valid, serviceId: id, isActive: true }).ok).toBe(
      true,
    );
    expect(parseForm(serviceUpdateSchema, { ...valid, serviceId: "x", isActive: true }).ok).toBe(
      false,
    );
  });
});

describe("schedule schemas", () => {
  it("accepts ordered working hours as minutes", () => {
    const parsed = parseForm(ruleSchema, {
      doctorId: id,
      weekday: "3",
      startMinute: "09:00",
      endMinute: "12:30",
    });
    expect(
      parsed.ok && [parsed.data.weekday, parsed.data.startMinute, parsed.data.endMinute],
    ).toEqual([3, 540, 750]);
  });

  it("rejects reversed hours, bad times and weekdays outside 1 to 7", () => {
    expect(
      parseForm(ruleSchema, {
        doctorId: id,
        weekday: "1",
        startMinute: "12:00",
        endMinute: "09:00",
      }),
    ).toEqual({ ok: false, fields: { endMinute: "timeOrder" } });
    expect(
      parseForm(ruleSchema, {
        doctorId: id,
        weekday: "8",
        startMinute: "99:00",
        endMinute: "10:00",
      }).ok,
    ).toBe(false);
  });

  it("requires a type and both bounds for time off", () => {
    expect(
      parseForm(exceptionSchema, {
        doctorId: id,
        start: "2026-05-01T09:00",
        end: "2026-05-02T09:00",
        kind: "holiday",
      }).ok,
    ).toBe(true);
    expect(parseForm(exceptionSchema, { doctorId: id, start: "", end: "", kind: "x" })).toEqual({
      ok: false,
      fields: { start: "dateTimeInvalid", end: "dateTimeInvalid", kind: "selectionInvalid" },
    });
  });
});

describe("profile and status schemas", () => {
  it("allows empty optional contact fields", () => {
    expect(
      parseForm(profileSchema, {
        displayName: "Clinic",
        address: "Street 1",
        contactPhone: "",
        contactEmail: "",
      }).ok,
    ).toBe(true);
  });

  it("validates phone and email when present", () => {
    expect(
      parseForm(profileSchema, {
        displayName: "Clinic",
        address: "Street 1",
        contactPhone: "call",
        contactEmail: "nope",
      }),
    ).toEqual({
      ok: false,
      fields: { contactPhone: "phoneInvalid", contactEmail: "emailInvalid" },
    });
  });

  it("only accepts clinic-settable statuses", () => {
    expect(parseForm(statusSchema, { appointmentId: id, status: "completed" }).ok).toBe(true);
    expect(parseForm(statusSchema, { appointmentId: id, status: "pending" }).ok).toBe(false);
    expect(parseForm(statusSchema, { appointmentId: "nope", status: "cancelled" }).ok).toBe(false);
  });
});

describe("clinic messages", () => {
  it.each(Object.entries({ en, lv, lt, et }))(
    "%s defines every action code",
    (_locale, messages) => {
      const codes = Object.keys(messages.ClinicAdmin.codes).sort();
      expect(codes).toEqual([...clinicCodes].sort());
    },
  );
});
