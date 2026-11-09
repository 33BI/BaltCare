import { z } from "zod";
import { parseDateKey } from "./time-zone";

const uuidSchema = z.uuid();
const instantSchema = z.iso.datetime();

export function parseUuid(value: string | undefined): string | null {
  const result = uuidSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function parseInstant(value: string | undefined): Date | null {
  const result = instantSchema.safeParse(value);
  return result.success ? new Date(result.data) : null;
}

export function parseDateParam(value: string | undefined): string | undefined {
  return value !== undefined && parseDateKey(value) !== null ? value : undefined;
}

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const noticeValues = ["booked", "rescheduled", "cancelled"] as const;
export type NoticeValue = (typeof noticeValues)[number];

export function parseNotice(value: string | undefined): NoticeValue | undefined {
  return noticeValues.find((notice) => notice === value);
}

export const changeErrorValues = [
  "not_found",
  "not_active",
  "too_late",
  "same_time",
  "slot_unavailable",
  "patient_overlap",
  "service_not_found",
  "idempotency_conflict",
  "invalid",
] as const;
export type ChangeError = (typeof changeErrorValues)[number];

export function parseChangeError(value: string | undefined): ChangeError | undefined {
  return changeErrorValues.find((error) => error === value);
}
