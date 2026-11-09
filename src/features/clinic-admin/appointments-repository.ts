import { and, asc, desc, eq, gte, inArray, lt, notInArray, or, type SQL } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { appointments, doctors, patientProfiles, services, user } from "@/server/db/schema";
import type { AppointmentRow, Executor } from "@/features/booking/booking-repository";
import { activeStatuses, type AppointmentStatus } from "@/features/booking/status";
import type { ConsultationTypeValue } from "@/features/search/search-criteria";

export type ClinicAppointment = {
  id: string;
  status: AppointmentStatus;
  startsAt: Date;
  endsAt: Date;
  patientName: string;
  patientPhone: string | null;
  doctorId: string;
  doctorName: string;
  serviceName: string;
  consultationType: ConsultationTypeValue;
  priceCents: number;
};

export type AppointmentFilter = {
  from?: Date;
  to?: Date;
  upcomingFrom?: Date;
  pastBefore?: Date;
  doctorId?: string;
};

export async function listClinicAppointments(
  clinicId: string,
  filter: AppointmentFilter,
  limit = 200,
): Promise<ClinicAppointment[]> {
  const conditions: SQL[] = [eq(appointments.clinicId, clinicId)];
  if (filter.from) {
    conditions.push(gte(appointments.startsAt, filter.from));
  }
  if (filter.to) {
    conditions.push(lt(appointments.startsAt, filter.to));
  }
  if (filter.upcomingFrom) {
    conditions.push(
      gte(appointments.endsAt, filter.upcomingFrom),
      inArray(appointments.status, [...activeStatuses]),
    );
  }
  if (filter.pastBefore) {
    const ended = lt(appointments.endsAt, filter.pastBefore);
    const inactive = notInArray(appointments.status, [...activeStatuses]);
    conditions.push(or(ended, inactive) ?? ended);
  }
  if (filter.doctorId) {
    conditions.push(eq(appointments.doctorId, filter.doctorId));
  }

  return getDatabase()
    .select({
      id: appointments.id,
      status: appointments.status,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      patientName: user.name,
      patientPhone: user.phone,
      doctorId: doctors.id,
      doctorName: doctors.displayName,
      serviceName: services.name,
      consultationType: appointments.consultationType,
      priceCents: appointments.priceCents,
    })
    .from(appointments)
    .innerJoin(patientProfiles, eq(patientProfiles.id, appointments.patientId))
    .innerJoin(user, eq(user.id, patientProfiles.userId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .where(and(...conditions))
    .orderBy(filter.pastBefore ? desc(appointments.startsAt) : asc(appointments.startsAt))
    .limit(limit);
}

export async function lockClinicAppointment(
  executor: Executor,
  clinicId: string,
  appointmentId: string,
): Promise<AppointmentRow | null> {
  const [row] = await executor
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.clinicId, clinicId)))
    .for("update")
    .limit(1);
  return row ?? null;
}

export async function countClinicAppointments(
  clinicId: string,
  range: { from: Date; to: Date },
): Promise<number> {
  const rows = await getDatabase()
    .select({ status: appointments.status })
    .from(appointments)
    .where(
      and(
        eq(appointments.clinicId, clinicId),
        gte(appointments.startsAt, range.from),
        lt(appointments.startsAt, range.to),
      ),
    );
  return rows.filter((row) => row.status === "confirmed" || row.status === "pending").length;
}
