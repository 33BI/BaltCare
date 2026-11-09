import { and, asc, eq, gt, inArray, lt, ne, type SQL } from "drizzle-orm";
import type { CountryCode } from "@/lib/countries";
import { getDatabase, type Executor } from "@/server/db/client";
import {
  appointments,
  appointmentStatusHistory,
  availabilityExceptions,
  availabilityRules,
  cities,
  clinics,
  countries,
  doctors,
  patientProfiles,
  services,
  specialties,
} from "@/server/db/schema";
import { minutesFromTime, type AvailabilityRuleInput, type TimeRange } from "./slots";
import { activeStatuses, type AppointmentStatus } from "./status";
import type { AppointmentView, ServiceContext } from "./types";

export type { Executor, Transaction } from "@/server/db/client";

const serviceContextColumns = {
  serviceId: services.id,
  doctorId: services.doctorId,
  clinicId: services.clinicId,
  durationMinutes: services.durationMinutes,
  priceCents: services.priceCents,
  consultationType: services.consultationType,
  serviceName: services.name,
  isActive: services.isActive,
  doctorSlug: doctors.slug,
  doctorName: doctors.displayName,
  doctorTitle: doctors.professionalTitle,
  doctorStatus: doctors.verificationStatus,
  clinicSlug: clinics.slug,
  clinicName: clinics.displayName,
  address: clinics.address,
  countryCode: clinics.countryCode,
  clinicStatus: clinics.verificationStatus,
  cityName: cities.name,
  timeZone: countries.timeZone,
};

export async function findServiceContext(
  executor: Executor,
  serviceId: string,
  options: { requireActive: boolean },
): Promise<ServiceContext | null> {
  const [row] = await executor
    .select(serviceContextColumns)
    .from(services)
    .innerJoin(doctors, eq(doctors.id, services.doctorId))
    .innerJoin(clinics, eq(clinics.id, services.clinicId))
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .innerJoin(countries, eq(countries.code, clinics.countryCode))
    .where(eq(services.id, serviceId))
    .limit(1);

  if (
    !row ||
    (options.requireActive && !row.isActive) ||
    row.doctorStatus === "rejected" ||
    row.clinicStatus === "rejected"
  ) {
    return null;
  }

  return {
    serviceId: row.serviceId,
    doctorId: row.doctorId,
    clinicId: row.clinicId,
    durationMinutes: row.durationMinutes,
    priceCents: row.priceCents,
    consultationType: row.consultationType,
    serviceName: row.serviceName,
    timeZone: row.timeZone,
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
      countryCode: row.countryCode,
    },
  };
}

export type ScheduleInputs = {
  rules: AvailabilityRuleInput[];
  exceptions: TimeRange[];
  booked: TimeRange[];
};

export async function loadScheduleInputs(
  executor: Executor,
  context: Pick<ServiceContext, "doctorId" | "clinicId">,
  window: TimeRange,
  excludeAppointmentId?: string,
): Promise<ScheduleInputs> {
  const bookedConditions: SQL[] = [
    eq(appointments.doctorId, context.doctorId),
    inArray(appointments.status, [...activeStatuses]),
    lt(appointments.startsAt, window.end),
    gt(appointments.endsAt, window.start),
  ];
  if (excludeAppointmentId) {
    bookedConditions.push(ne(appointments.id, excludeAppointmentId));
  }

  const [ruleRows, exceptionRows, bookedRows] = await Promise.all([
    executor
      .select()
      .from(availabilityRules)
      .where(
        and(
          eq(availabilityRules.doctorId, context.doctorId),
          eq(availabilityRules.clinicId, context.clinicId),
        ),
      ),
    executor
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          eq(availabilityExceptions.doctorId, context.doctorId),
          eq(availabilityExceptions.clinicId, context.clinicId),
          lt(availabilityExceptions.startAt, window.end),
          gt(availabilityExceptions.endAt, window.start),
        ),
      ),
    executor
      .select({ start: appointments.startsAt, end: appointments.endsAt })
      .from(appointments)
      .where(and(...bookedConditions)),
  ]);

  return {
    rules: ruleRows.map((rule) => ({
      weekday: rule.weekday,
      startMinute: minutesFromTime(rule.startTime),
      endMinute: minutesFromTime(rule.endTime),
      effectiveFrom: rule.effectiveFrom,
      effectiveTo: rule.effectiveTo,
    })),
    exceptions: exceptionRows.map((row) => ({ start: row.startAt, end: row.endAt })),
    booked: bookedRows,
  };
}

export type AppointmentRow = typeof appointments.$inferSelect;

export async function findByIdempotencyKey(
  executor: Executor,
  patientId: string,
  idempotencyKey: string,
): Promise<AppointmentRow | null> {
  const [row] = await executor
    .select()
    .from(appointments)
    .where(
      and(eq(appointments.patientId, patientId), eq(appointments.idempotencyKey, idempotencyKey)),
    )
    .limit(1);
  return row ?? null;
}

export async function insertAppointment(
  executor: Executor,
  values: typeof appointments.$inferInsert,
  changedBy: string,
): Promise<AppointmentRow> {
  const [row] = await executor.insert(appointments).values(values).returning();
  if (!row) {
    throw new Error("Appointment was not persisted");
  }
  await executor.insert(appointmentStatusHistory).values({
    appointmentId: row.id,
    previousStatus: null,
    newStatus: row.status,
    note: "booked",
    changedBy,
  });
  return row;
}

export async function lockOwnedAppointment(
  executor: Executor,
  patientId: string,
  appointmentId: string,
): Promise<AppointmentRow | null> {
  const [row] = await executor
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.patientId, patientId)))
    .for("update")
    .limit(1);
  return row ?? null;
}

export async function updateAppointmentTime(
  executor: Executor,
  appointment: AppointmentRow,
  startsAt: Date,
  endsAt: Date,
  changedBy: string,
): Promise<void> {
  await executor
    .update(appointments)
    .set({ startsAt, endsAt, updatedAt: new Date() })
    .where(eq(appointments.id, appointment.id));
  await executor.insert(appointmentStatusHistory).values({
    appointmentId: appointment.id,
    previousStatus: appointment.status,
    newStatus: appointment.status,
    note: "rescheduled",
    changedBy,
  });
}

export async function updateAppointmentStatus(
  executor: Executor,
  appointment: AppointmentRow,
  status: AppointmentStatus,
  note: string,
  changedBy: string,
): Promise<void> {
  await executor
    .update(appointments)
    .set({ status, updatedAt: new Date() })
    .where(eq(appointments.id, appointment.id));
  await executor.insert(appointmentStatusHistory).values({
    appointmentId: appointment.id,
    previousStatus: appointment.status,
    newStatus: status,
    note,
    changedBy,
  });
}

type ViewRow = {
  id: string;
  status: AppointmentStatus;
  startsAt: Date;
  endsAt: Date;
  consultationType: AppointmentView["consultationType"];
  priceCents: number;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  doctorSlug: string;
  doctorName: string;
  doctorTitle: string;
  clinicSlug: string;
  clinicName: string;
  address: string;
  cityName: string;
  timeZone: string;
};

export async function listAppointmentRows(
  userId: string,
  appointmentId?: string,
): Promise<ViewRow[]> {
  const conditions: SQL[] = [eq(patientProfiles.userId, userId)];
  if (appointmentId) {
    conditions.push(eq(appointments.id, appointmentId));
  }

  return getDatabase()
    .select({
      id: appointments.id,
      status: appointments.status,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      consultationType: appointments.consultationType,
      priceCents: appointments.priceCents,
      serviceId: services.id,
      serviceName: services.name,
      durationMinutes: services.durationMinutes,
      doctorSlug: doctors.slug,
      doctorName: doctors.displayName,
      doctorTitle: doctors.professionalTitle,
      clinicSlug: clinics.slug,
      clinicName: clinics.displayName,
      address: clinics.address,
      cityName: cities.name,
      timeZone: countries.timeZone,
    })
    .from(appointments)
    .innerJoin(patientProfiles, eq(patientProfiles.id, appointments.patientId))
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(clinics, eq(clinics.id, appointments.clinicId))
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .innerJoin(countries, eq(countries.code, clinics.countryCode))
    .where(and(...conditions))
    .orderBy(asc(appointments.startsAt));
}

export type BatchScheduleInputs = {
  offerings: {
    doctorId: string;
    clinicId: string;
    durationMinutes: number;
    timeZone: string;
    consultationType: "in_person" | "video";
    priceCents: number;
    countryCode: CountryCode;
    citySlug: string;
    specialtySlug: string;
  }[];
  rules: (AvailabilityRuleInput & { doctorId: string; clinicId: string })[];
  exceptions: (TimeRange & { doctorId: string; clinicId: string })[];
  booked: (TimeRange & { doctorId: string })[];
};

export async function loadBatchScheduleInputs(
  doctorIds: string[],
  window: TimeRange,
): Promise<BatchScheduleInputs> {
  const database = getDatabase();
  const [offeringRows, ruleRows, exceptionRows, bookedRows] = await Promise.all([
    database
      .select({
        doctorId: services.doctorId,
        clinicId: services.clinicId,
        durationMinutes: services.durationMinutes,
        timeZone: countries.timeZone,
        consultationType: services.consultationType,
        priceCents: services.priceCents,
        countryCode: clinics.countryCode,
        citySlug: cities.slug,
        specialtySlug: specialties.slug,
      })
      .from(services)
      .innerJoin(clinics, eq(clinics.id, services.clinicId))
      .innerJoin(cities, eq(cities.id, clinics.cityId))
      .innerJoin(specialties, eq(specialties.id, services.specialtyId))
      .innerJoin(countries, eq(countries.code, clinics.countryCode))
      .where(and(inArray(services.doctorId, doctorIds), eq(services.isActive, true))),
    database.select().from(availabilityRules).where(inArray(availabilityRules.doctorId, doctorIds)),
    database
      .select()
      .from(availabilityExceptions)
      .where(
        and(
          inArray(availabilityExceptions.doctorId, doctorIds),
          lt(availabilityExceptions.startAt, window.end),
          gt(availabilityExceptions.endAt, window.start),
        ),
      ),
    database
      .select({
        doctorId: appointments.doctorId,
        start: appointments.startsAt,
        end: appointments.endsAt,
      })
      .from(appointments)
      .where(
        and(
          inArray(appointments.doctorId, doctorIds),
          inArray(appointments.status, [...activeStatuses]),
          lt(appointments.startsAt, window.end),
          gt(appointments.endsAt, window.start),
        ),
      ),
  ]);

  return {
    offerings: offeringRows,
    rules: ruleRows.map((rule) => ({
      doctorId: rule.doctorId,
      clinicId: rule.clinicId,
      weekday: rule.weekday,
      startMinute: minutesFromTime(rule.startTime),
      endMinute: minutesFromTime(rule.endTime),
      effectiveFrom: rule.effectiveFrom,
      effectiveTo: rule.effectiveTo,
    })),
    exceptions: exceptionRows.map((row) => ({
      doctorId: row.doctorId,
      clinicId: row.clinicId,
      start: row.startAt,
      end: row.endAt,
    })),
    booked: bookedRows,
  };
}
