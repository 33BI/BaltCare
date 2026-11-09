import { getDatabase } from "@/server/db/client";
import { ensurePatientProfileId } from "@/features/patients/patient-repository";
import { isSlotBookable } from "./availability-service";
import {
  findByIdempotencyKey,
  findServiceContext,
  insertAppointment,
  listAppointmentRows,
  lockOwnedAppointment,
  updateAppointmentStatus,
  updateAppointmentTime,
  type AppointmentRow,
  type Executor,
} from "./booking-repository";
import { isWithinFreeChangeWindow } from "./policy";
import { isActiveStatus } from "./status";
import type { AppointmentView } from "./types";

export type BookingFailure =
  | "service_not_found"
  | "slot_unavailable"
  | "patient_overlap"
  | "idempotency_conflict"
  | "not_found"
  | "not_active"
  | "too_late"
  | "same_time";

export type BookingResult<Value> =
  { ok: true; value: Value } | { ok: false; reason: BookingFailure };

export type BookedAppointment = { appointmentId: string; replayed: boolean };

class RuleViolation extends Error {
  constructor(readonly reason: BookingFailure) {
    super(reason);
  }
}

function succeed<Value>(value: Value): BookingResult<Value> {
  return { ok: true, value };
}

function fail(reason: BookingFailure): { ok: false; reason: BookingFailure } {
  return { ok: false, reason };
}

type DatabaseErrorDetails = { code?: string; constraint?: string };

function readDatabaseError(error: unknown): DatabaseErrorDetails {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === "object" && current !== null; depth += 1) {
    if ("code" in current && typeof current.code === "string") {
      return {
        code: current.code,
        ...("constraint" in current && typeof current.constraint === "string"
          ? { constraint: current.constraint }
          : {}),
      };
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return {};
}

function isConstraintViolation(details: DatabaseErrorDetails): boolean {
  return details.code === "23P01" || details.code === "23505";
}

function failureFromConstraint(details: DatabaseErrorDetails): BookingFailure {
  return details.constraint === "appointment_patient_no_overlap"
    ? "patient_overlap"
    : "slot_unavailable";
}

type BookInput = {
  userId: string;
  serviceId: string;
  startsAt: Date;
  idempotencyKey: string;
};

async function replayOf(
  executor: Executor,
  patientId: string,
  input: BookInput,
): Promise<BookingResult<BookedAppointment> | null> {
  const existing = await findByIdempotencyKey(executor, patientId, input.idempotencyKey);
  if (!existing) {
    return null;
  }
  const isSameRequest =
    existing.serviceId === input.serviceId &&
    existing.startsAt.getTime() === input.startsAt.getTime();
  return isSameRequest
    ? succeed({ appointmentId: existing.id, replayed: true })
    : fail("idempotency_conflict");
}

export async function bookAppointment(
  input: BookInput,
  now: Date = new Date(),
): Promise<BookingResult<BookedAppointment>> {
  const database = getDatabase();
  const patientId = await ensurePatientProfileId(input.userId);

  const replay = await replayOf(database, patientId, input);
  if (replay) {
    return replay;
  }
  const context = await findServiceContext(database, input.serviceId, { requireActive: true });
  if (!context) {
    return fail("service_not_found");
  }

  try {
    const row = await database.transaction(async (transaction) => {
      if (!(await isSlotBookable(transaction, context, input.startsAt, now))) {
        throw new RuleViolation("slot_unavailable");
      }
      return insertAppointment(
        transaction,
        {
          patientId,
          doctorId: context.doctorId,
          clinicId: context.clinicId,
          serviceId: context.serviceId,
          startsAt: input.startsAt,
          endsAt: new Date(input.startsAt.getTime() + context.durationMinutes * 60_000),
          status: "confirmed",
          consultationType: context.consultationType,
          priceCents: context.priceCents,
          idempotencyKey: input.idempotencyKey,
        },
        input.userId,
      );
    });
    return succeed({ appointmentId: row.id, replayed: false });
  } catch (error) {
    if (error instanceof RuleViolation) {
      return fail(error.reason);
    }
    const details = readDatabaseError(error);
    if (isConstraintViolation(details)) {
      return (await replayOf(database, patientId, input)) ?? fail(failureFromConstraint(details));
    }
    throw error;
  }
}

type ChangeInput = { userId: string; appointmentId: string };

async function loadChangeable(
  executor: Executor,
  patientId: string,
  appointmentId: string,
  now: Date,
): Promise<AppointmentRow> {
  const appointment = await lockOwnedAppointment(executor, patientId, appointmentId);
  if (!appointment) {
    throw new RuleViolation("not_found");
  }
  if (!isActiveStatus(appointment.status)) {
    throw new RuleViolation("not_active");
  }
  if (!isWithinFreeChangeWindow(appointment.startsAt, now)) {
    throw new RuleViolation("too_late");
  }
  return appointment;
}

export async function cancelAppointment(
  input: ChangeInput,
  now: Date = new Date(),
): Promise<BookingResult<null>> {
  const patientId = await ensurePatientProfileId(input.userId);
  try {
    await getDatabase().transaction(async (transaction) => {
      const appointment = await loadChangeable(transaction, patientId, input.appointmentId, now);
      await updateAppointmentStatus(
        transaction,
        appointment,
        "cancelled",
        "cancelled_by_patient",
        input.userId,
      );
    });
    return succeed(null);
  } catch (error) {
    if (error instanceof RuleViolation) {
      return fail(error.reason);
    }
    throw error;
  }
}

export async function rescheduleAppointment(
  input: ChangeInput & { startsAt: Date },
  now: Date = new Date(),
): Promise<BookingResult<null>> {
  const patientId = await ensurePatientProfileId(input.userId);
  try {
    await getDatabase().transaction(async (transaction) => {
      const appointment = await loadChangeable(transaction, patientId, input.appointmentId, now);
      if (appointment.startsAt.getTime() === input.startsAt.getTime()) {
        throw new RuleViolation("same_time");
      }
      const context = await findServiceContext(transaction, appointment.serviceId, {
        requireActive: false,
      });
      if (!context) {
        throw new RuleViolation("service_not_found");
      }
      if (!(await isSlotBookable(transaction, context, input.startsAt, now, appointment.id))) {
        throw new RuleViolation("slot_unavailable");
      }
      await updateAppointmentTime(
        transaction,
        appointment,
        input.startsAt,
        new Date(input.startsAt.getTime() + context.durationMinutes * 60_000),
        input.userId,
      );
    });
    return succeed(null);
  } catch (error) {
    if (error instanceof RuleViolation) {
      return fail(error.reason);
    }
    const details = readDatabaseError(error);
    if (isConstraintViolation(details)) {
      return fail(failureFromConstraint(details));
    }
    throw error;
  }
}

function toView(
  row: Awaited<ReturnType<typeof listAppointmentRows>>[number],
  now: Date,
): AppointmentView {
  const isChangeable = isActiveStatus(row.status) && isWithinFreeChangeWindow(row.startsAt, now);
  return {
    id: row.id,
    status: row.status,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    timeZone: row.timeZone,
    consultationType: row.consultationType,
    priceCents: row.priceCents,
    serviceId: row.serviceId,
    serviceName: row.serviceName,
    durationMinutes: row.durationMinutes,
    doctor: {
      slug: row.doctorSlug,
      displayName: row.doctorName,
      professionalTitle: row.doctorTitle,
    },
    clinic: {
      slug: row.clinicSlug,
      displayName: row.clinicName,
      address: row.address,
      cityName: row.cityName,
    },
    canCancel: isChangeable,
    canReschedule: isChangeable,
  };
}

export async function listAppointments(
  userId: string,
  now: Date = new Date(),
): Promise<{ upcoming: AppointmentView[]; past: AppointmentView[] }> {
  const views = (await listAppointmentRows(userId)).map((row) => toView(row, now));
  const isUpcoming = (view: AppointmentView) =>
    isActiveStatus(view.status) && view.endsAt.getTime() >= now.getTime();

  return {
    upcoming: views.filter(isUpcoming),
    past: views.filter((view) => !isUpcoming(view)).reverse(),
  };
}

export async function getAppointment(
  userId: string,
  appointmentId: string,
  now: Date = new Date(),
): Promise<AppointmentView | null> {
  const [row] = await listAppointmentRows(userId, appointmentId);
  return row ? toView(row, now) : null;
}
