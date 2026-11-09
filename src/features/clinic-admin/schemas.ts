import { z } from "zod";
import { consultationTypes, doctorLanguageCodes } from "@/features/search/search-criteria";
import { parseTimeOfDay } from "@/features/booking/time-zone";
import { clinicCodes, type ClinicCode, type FieldErrors } from "./action-state";

const phonePattern = /^\+?[0-9 ()-]{6,20}$/;

export function parseEuroToCents(value: string): number | null {
  const match = /^(\d{1,4})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) {
    return null;
  }
  const euros = Number(match[1]);
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  return euros * 100 + cents;
}

const text = (minimum: number, maximum: number, code: ClinicCode) =>
  z.string().trim().min(minimum, { error: code }).max(maximum, { error: code });

const optionalText = (maximum: number, code: ClinicCode) =>
  z.string().trim().max(maximum, { error: code });

const uuid = z.uuid({ error: "selectionInvalid" });

const price = z.string().transform((value, context) => {
  const cents = parseEuroToCents(value);
  if (cents === null || cents > 1_000_000) {
    context.addIssue({ code: "custom", message: "priceInvalid" });
    return z.NEVER;
  }
  return cents;
});

const timeOfDay = z.string().transform((value, context) => {
  const minutes = parseTimeOfDay(value);
  if (minutes === null) {
    context.addIssue({ code: "custom", message: "timeInvalid" });
    return z.NEVER;
  }
  return minutes;
});

const duration = z.coerce
  .number({ error: "durationInvalid" })
  .int({ error: "durationInvalid" })
  .min(5, { error: "durationInvalid" })
  .max(240, { error: "durationInvalid" });

const optionalYears = z
  .string()
  .trim()
  .transform((value, context) => {
    if (value === "") {
      return null;
    }
    const years = Number(value);
    if (!Number.isInteger(years) || years < 0 || years > 70) {
      context.addIssue({ code: "custom", message: "yearsInvalid" });
      return z.NEVER;
    }
    return years;
  });

export const doctorSchema = z.object({
  displayName: text(2, 100, "nameLength"),
  professionalTitle: text(2, 100, "titleLength"),
  yearsOfExperience: optionalYears,
  biography: optionalText(2000, "biographyLong"),
  specialtyIds: z.array(uuid).min(1, { error: "specialtyRequired" }),
  languages: z.array(z.enum(doctorLanguageCodes)).min(1, { error: "languageRequired" }),
});

export const serviceCreateSchema = z.object({
  doctorId: uuid,
  specialtyId: uuid,
  name: text(2, 100, "serviceNameLength"),
  durationMinutes: duration,
  price,
  consultationType: z.enum(consultationTypes, { error: "selectionInvalid" }),
});

export const serviceUpdateSchema = z.object({
  serviceId: uuid,
  name: text(2, 100, "serviceNameLength"),
  durationMinutes: duration,
  price,
  isActive: z.boolean(),
});

export const ruleSchema = z
  .object({
    doctorId: uuid,
    weekday: z.coerce.number({ error: "selectionInvalid" }).int().min(1).max(7),
    startMinute: timeOfDay,
    endMinute: timeOfDay,
  })
  .refine((rule) => rule.endMinute > rule.startMinute, {
    path: ["endMinute"],
    error: "timeOrder",
  });

export const exceptionSchema = z.object({
  doctorId: uuid,
  start: z.string().min(1, { error: "dateTimeInvalid" }),
  end: z.string().min(1, { error: "dateTimeInvalid" }),
  kind: z.enum(["time_off", "holiday", "blocked"], { error: "selectionInvalid" }),
});

export const profileSchema = z.object({
  displayName: text(2, 100, "nameLength"),
  address: text(3, 200, "addressLength"),
  contactPhone: z
    .string()
    .trim()
    .refine((value) => value === "" || phonePattern.test(value), { error: "phoneInvalid" }),
  contactEmail: z
    .string()
    .trim()
    .refine((value) => value === "" || z.email().safeParse(value).success, {
      error: "emailInvalid",
    }),
});

export const statusSchema = z.object({
  appointmentId: uuid,
  status: z.enum(["confirmed", "cancelled", "completed", "no_show"], { error: "invalid" }),
});

export const idSchema = z.object({ id: uuid });

const knownCodes: readonly string[] = clinicCodes;

function toCode(message: string): ClinicCode {
  return clinicCodes.find((code) => code === message) ?? "invalid";
}

export type ParsedForm<Schema extends z.ZodType> =
  { ok: true; data: z.output<Schema> } | { ok: false; fields: FieldErrors };

export function parseForm<Schema extends z.ZodType>(
  schema: Schema,
  raw: unknown,
): ParsedForm<Schema> {
  const result = schema.safeParse(raw);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  const fields: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (fields[key] === undefined) {
      fields[key] = knownCodes.includes(issue.message) ? toCode(issue.message) : "invalid";
    }
  }
  return { ok: false, fields };
}

export function formValues(
  formData: FormData,
  multiple: readonly string[] = [],
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    values[key] = formData.get(key);
  }
  for (const key of multiple) {
    values[key] = formData.getAll(key);
  }
  return values;
}
