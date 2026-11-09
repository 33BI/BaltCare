import { and, eq, gte, inArray, lt } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import {
  appointments,
  cities,
  clinicMembers,
  clinics,
  countries,
  doctorClinics,
  doctors,
  patientProfiles,
} from "@/server/db/schema";
import { notifyUser } from "./notification-service";
import type { NotificationPayload } from "./types";

type AppointmentContext = {
  appointmentId: string;
  patientUserId: string;
  clinicSlug: string;
  clinicId: string;
  clinicName: string;
  doctorName: string;
  startsAt: Date;
  timeZone: string;
  adminIds: string[];
};

async function loadContext(appointmentId: string): Promise<AppointmentContext | null> {
  const database = getDatabase();
  const [row] = await database
    .select({
      appointmentId: appointments.id,
      patientUserId: patientProfiles.userId,
      clinicId: clinics.id,
      clinicSlug: clinics.slug,
      clinicName: clinics.displayName,
      doctorName: doctors.displayName,
      startsAt: appointments.startsAt,
      timeZone: countries.timeZone,
    })
    .from(appointments)
    .innerJoin(patientProfiles, eq(patientProfiles.id, appointments.patientId))
    .innerJoin(clinics, eq(clinics.id, appointments.clinicId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .innerJoin(countries, eq(countries.code, clinics.countryCode))
    .where(eq(appointments.id, appointmentId));
  if (!row) {
    return null;
  }
  const admins = await database
    .select({ userId: clinicMembers.userId })
    .from(clinicMembers)
    .where(eq(clinicMembers.clinicId, row.clinicId));
  return { ...row, adminIds: admins.map((admin) => admin.userId) };
}

function payloadOf(context: AppointmentContext): NotificationPayload {
  return {
    appointmentId: context.appointmentId,
    startsAt: context.startsAt.toISOString(),
    timeZone: context.timeZone,
    doctorName: context.doctorName,
    clinicName: context.clinicName,
  };
}

function appointmentPath(context: AppointmentContext): string {
  return `/account/appointments/${context.appointmentId}`;
}

function clinicPath(context: AppointmentContext): string {
  return `/clinic/${context.clinicSlug}/appointments`;
}

async function notifyAdmins(
  context: AppointmentContext,
  type:
    "clinic_booking_received" | "clinic_appointment_rescheduled" | "clinic_appointment_cancelled",
  dedupeKey: string,
): Promise<void> {
  await Promise.all(
    context.adminIds.map((userId) =>
      notifyUser({
        userId,
        type,
        payload: payloadOf(context),
        path: clinicPath(context),
        dedupeKey: `${dedupeKey}:${userId}`,
      }),
    ),
  );
}

export async function notifyBookingConfirmed(appointmentId: string): Promise<void> {
  const context = await loadContext(appointmentId);
  if (!context) {
    return;
  }
  await Promise.all([
    notifyUser({
      userId: context.patientUserId,
      type: "booking_confirmed",
      payload: payloadOf(context),
      path: appointmentPath(context),
      dedupeKey: `booking_confirmed:${appointmentId}`,
    }),
    notifyAdmins(context, "clinic_booking_received", `clinic_booking_received:${appointmentId}`),
  ]);
}

export async function notifyAppointmentRescheduled(appointmentId: string): Promise<void> {
  const context = await loadContext(appointmentId);
  if (!context) {
    return;
  }
  const key = `${appointmentId}:${context.startsAt.toISOString()}`;
  await Promise.all([
    notifyUser({
      userId: context.patientUserId,
      type: "appointment_rescheduled",
      payload: payloadOf(context),
      path: appointmentPath(context),
      dedupeKey: `appointment_rescheduled:${key}`,
    }),
    notifyAdmins(
      context,
      "clinic_appointment_rescheduled",
      `clinic_appointment_rescheduled:${key}`,
    ),
  ]);
}

export async function notifyAppointmentCancelled(
  appointmentId: string,
  cancelledBy: "patient" | "clinic",
): Promise<void> {
  const context = await loadContext(appointmentId);
  if (!context) {
    return;
  }
  if (cancelledBy === "clinic") {
    await notifyUser({
      userId: context.patientUserId,
      type: "appointment_cancelled_by_clinic",
      payload: payloadOf(context),
      path: appointmentPath(context),
      dedupeKey: `appointment_cancelled_by_clinic:${appointmentId}`,
    });
    return;
  }
  await notifyAdmins(
    context,
    "clinic_appointment_cancelled",
    `clinic_appointment_cancelled:${appointmentId}`,
  );
}

export async function notifyVerificationDecision(input: {
  kind: "clinic" | "doctor";
  resourceId: string;
  status: "pending" | "verified" | "rejected";
  note: string;
}): Promise<void> {
  const database = getDatabase();
  const subject =
    input.kind === "clinic"
      ? await database
          .select({ name: clinics.displayName, clinicId: clinics.id })
          .from(clinics)
          .where(eq(clinics.id, input.resourceId))
      : await database
          .select({ name: doctors.displayName, clinicId: doctorClinics.clinicId })
          .from(doctors)
          .innerJoin(doctorClinics, eq(doctorClinics.doctorId, doctors.id))
          .where(eq(doctors.id, input.resourceId));
  const name = subject[0]?.name;
  if (!name) {
    return;
  }
  const admins = await database
    .select({ userId: clinicMembers.userId, clinicSlug: clinics.slug })
    .from(clinicMembers)
    .innerJoin(clinics, eq(clinics.id, clinicMembers.clinicId))
    .where(
      inArray(
        clinicMembers.clinicId,
        subject.map((row) => row.clinicId),
      ),
    );

  await Promise.all(
    admins.map((admin) =>
      notifyUser({
        userId: admin.userId,
        type: "clinic_verification_decision",
        payload: {
          subject: input.kind,
          name,
          doctorName: input.kind === "doctor" ? name : "",
          clinicName: input.kind === "clinic" ? name : "",
          decision: input.status,
          note: input.note,
        },
        path: `/clinic/${admin.clinicSlug}`,
      }),
    ),
  );
}

export const reminderLeadHours = { from: 20, to: 28 } as const;

export async function sendDueReminders(now: Date = new Date()): Promise<{ sent: number }> {
  const hours = 3_600_000;
  const due = await getDatabase()
    .select({ id: appointments.id })
    .from(appointments)
    .where(
      and(
        eq(appointments.status, "confirmed"),
        gte(appointments.startsAt, new Date(now.getTime() + reminderLeadHours.from * hours)),
        lt(appointments.startsAt, new Date(now.getTime() + reminderLeadHours.to * hours)),
      ),
    );

  for (const appointment of due) {
    const context = await loadContext(appointment.id);
    if (context) {
      await notifyUser({
        userId: context.patientUserId,
        type: "appointment_reminder",
        payload: payloadOf(context),
        path: appointmentPath(context),
        dedupeKey: `appointment_reminder:${appointment.id}`,
      });
    }
  }
  return { sent: due.length };
}
