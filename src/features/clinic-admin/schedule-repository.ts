import { and, asc, eq, gt, inArray, lt } from "drizzle-orm";
import { formatMinutes } from "@/features/booking/time-zone";
import { minutesFromTime } from "@/features/booking/slots";
import { activeStatuses } from "@/features/booking/status";
import { getDatabase } from "@/server/db/client";
import {
  appointments,
  availabilityExceptions,
  availabilityRules,
  doctorClinics,
} from "@/server/db/schema";

export const scheduleEffectiveFrom = "2020-01-01";

export type ScheduleRule = { id: string; weekday: number; startMinute: number; endMinute: number };

export type ExceptionKind = "time_off" | "holiday" | "blocked";

export type ScheduleException = { id: string; startAt: Date; endAt: Date; kind: ExceptionKind };

export type RuleInput = { weekday: number; startMinute: number; endMinute: number };

export type ExceptionInput = { startAt: Date; endAt: Date; kind: ExceptionKind };

async function isDoctorOfClinic(
  executor: Pick<ReturnType<typeof getDatabase>, "select">,
  clinicId: string,
  doctorId: string,
): Promise<boolean> {
  const rows = await executor
    .select({ doctorId: doctorClinics.doctorId })
    .from(doctorClinics)
    .where(and(eq(doctorClinics.clinicId, clinicId), eq(doctorClinics.doctorId, doctorId)));
  return rows.length > 0;
}

export async function listDoctorSchedule(
  clinicId: string,
  doctorId: string,
  now: Date,
): Promise<{ rules: ScheduleRule[]; exceptions: ScheduleException[] } | null> {
  const database = getDatabase();
  if (!(await isDoctorOfClinic(database, clinicId, doctorId))) {
    return null;
  }
  const [ruleRows, exceptionRows] = await Promise.all([
    database
      .select()
      .from(availabilityRules)
      .where(
        and(eq(availabilityRules.clinicId, clinicId), eq(availabilityRules.doctorId, doctorId)),
      )
      .orderBy(asc(availabilityRules.weekday), asc(availabilityRules.startTime)),
    database
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.clinicId, clinicId),
          eq(availabilityExceptions.doctorId, doctorId),
          gt(availabilityExceptions.endAt, now),
        ),
      )
      .orderBy(asc(availabilityExceptions.startAt)),
  ]);

  return {
    rules: ruleRows.map((rule) => ({
      id: rule.id,
      weekday: rule.weekday,
      startMinute: minutesFromTime(rule.startTime),
      endMinute: minutesFromTime(rule.endTime),
    })),
    exceptions: exceptionRows.map((row) => ({
      id: row.id,
      startAt: row.startAt,
      endAt: row.endAt,
      kind: row.exceptionType,
    })),
  };
}

export async function addScheduleRule(
  clinicId: string,
  doctorId: string,
  input: RuleInput,
): Promise<{ ok: true } | { ok: false; reason: "doctor_not_found" | "overlap" }> {
  return getDatabase().transaction(async (transaction) => {
    if (!(await isDoctorOfClinic(transaction, clinicId, doctorId))) {
      return { ok: false, reason: "doctor_not_found" } as const;
    }
    const sameDay = await transaction
      .select()
      .from(availabilityRules)
      .where(
        and(
          eq(availabilityRules.clinicId, clinicId),
          eq(availabilityRules.doctorId, doctorId),
          eq(availabilityRules.weekday, input.weekday),
        ),
      )
      .for("update");
    const overlaps = sameDay.some(
      (rule) =>
        input.startMinute < minutesFromTime(rule.endTime) &&
        minutesFromTime(rule.startTime) < input.endMinute,
    );
    if (overlaps) {
      return { ok: false, reason: "overlap" } as const;
    }
    await transaction.insert(availabilityRules).values({
      doctorId,
      clinicId,
      weekday: input.weekday,
      startTime: formatMinutes(input.startMinute),
      endTime: formatMinutes(input.endMinute),
      effectiveFrom: scheduleEffectiveFrom,
    });
    return { ok: true } as const;
  });
}

export async function deleteScheduleRule(clinicId: string, ruleId: string): Promise<boolean> {
  const removed = await getDatabase()
    .delete(availabilityRules)
    .where(and(eq(availabilityRules.id, ruleId), eq(availabilityRules.clinicId, clinicId)))
    .returning({ id: availabilityRules.id });
  return removed.length > 0;
}

export async function addScheduleException(
  clinicId: string,
  doctorId: string,
  input: ExceptionInput,
): Promise<{ ok: true; affectedAppointments: number } | { ok: false; reason: "doctor_not_found" }> {
  return getDatabase().transaction(async (transaction) => {
    if (!(await isDoctorOfClinic(transaction, clinicId, doctorId))) {
      return { ok: false, reason: "doctor_not_found" } as const;
    }
    await transaction.insert(availabilityExceptions).values({
      doctorId,
      clinicId,
      startAt: input.startAt,
      endAt: input.endAt,
      exceptionType: input.kind,
    });
    const affected = await transaction
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.clinicId, clinicId),
          eq(appointments.doctorId, doctorId),
          inArray(appointments.status, [...activeStatuses]),
          lt(appointments.startsAt, input.endAt),
          gt(appointments.endsAt, input.startAt),
        ),
      );
    return { ok: true, affectedAppointments: affected.length } as const;
  });
}

export async function deleteScheduleException(
  clinicId: string,
  exceptionId: string,
): Promise<boolean> {
  const removed = await getDatabase()
    .delete(availabilityExceptions)
    .where(
      and(
        eq(availabilityExceptions.id, exceptionId),
        eq(availabilityExceptions.clinicId, clinicId),
      ),
    )
    .returning({ id: availabilityExceptions.id });
  return removed.length > 0;
}
