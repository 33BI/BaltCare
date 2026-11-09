import { getDatabase } from "@/server/db/client";
import { updateAppointmentStatus } from "@/features/booking/booking-repository";
import { canRecordOutcome, canTransition, type AppointmentStatus } from "@/features/booking/status";
import { lockClinicAppointment } from "./appointments-repository";

export type StatusChangeFailure = "not_found" | "invalid_transition" | "too_early";

export type StatusChangeResult = { ok: true } | { ok: false; reason: StatusChangeFailure };

class StatusRuleViolation extends Error {
  constructor(readonly reason: StatusChangeFailure) {
    super(reason);
  }
}

const notes: Record<AppointmentStatus, string> = {
  pending: "pending",
  confirmed: "confirmed_by_clinic",
  cancelled: "cancelled_by_clinic",
  completed: "completed_by_clinic",
  no_show: "no_show_recorded",
};

export async function changeAppointmentStatus(
  input: {
    clinicId: string;
    appointmentId: string;
    status: AppointmentStatus;
    userId: string;
  },
  now: Date = new Date(),
): Promise<StatusChangeResult> {
  try {
    await getDatabase().transaction(async (transaction) => {
      const appointment = await lockClinicAppointment(
        transaction,
        input.clinicId,
        input.appointmentId,
      );
      if (!appointment) {
        throw new StatusRuleViolation("not_found");
      }
      if (!canTransition(appointment.status, input.status)) {
        throw new StatusRuleViolation("invalid_transition");
      }
      const isOutcome = input.status === "completed" || input.status === "no_show";
      if (isOutcome && !canRecordOutcome(appointment.startsAt, now)) {
        throw new StatusRuleViolation("too_early");
      }
      await updateAppointmentStatus(
        transaction,
        appointment,
        input.status,
        notes[input.status],
        input.userId,
      );
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof StatusRuleViolation) {
      return { ok: false, reason: error.reason };
    }
    throw error;
  }
}
