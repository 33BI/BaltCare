import { and, eq, gte, lt } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { appointments, cities, clinics, doctorClinics, services } from "@/server/db/schema";
import { activeStatuses } from "@/features/booking/status";

export type ClinicProfileDetails = {
  displayName: string;
  legalName: string;
  address: string;
  contactPhone: string | null;
  contactEmail: string | null;
  cityName: string;
  verificationStatus: "pending" | "verified" | "rejected";
};

export type ClinicProfileInput = {
  displayName: string;
  address: string;
  contactPhone: string | null;
  contactEmail: string | null;
};

export async function getClinicProfileDetails(
  clinicId: string,
): Promise<ClinicProfileDetails | null> {
  const [row] = await getDatabase()
    .select({
      displayName: clinics.displayName,
      legalName: clinics.legalName,
      address: clinics.address,
      contactPhone: clinics.contactPhone,
      contactEmail: clinics.contactEmail,
      cityName: cities.name,
      verificationStatus: clinics.verificationStatus,
    })
    .from(clinics)
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .where(eq(clinics.id, clinicId));
  return row ?? null;
}

export async function updateClinicProfile(
  clinicId: string,
  input: ClinicProfileInput,
): Promise<boolean> {
  const updated = await getDatabase()
    .update(clinics)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(clinics.id, clinicId))
    .returning({ id: clinics.id });
  return updated.length > 0;
}

export type ClinicOverview = {
  doctorCount: number;
  activeServiceCount: number;
  appointmentsToday: number;
  appointmentsNextSevenDays: number;
};

export async function getClinicOverview(
  clinicId: string,
  today: { from: Date; to: Date },
  week: { from: Date; to: Date },
): Promise<ClinicOverview> {
  const database = getDatabase();
  const [doctorRows, serviceRows, weekRows] = await Promise.all([
    database
      .select({ doctorId: doctorClinics.doctorId })
      .from(doctorClinics)
      .where(eq(doctorClinics.clinicId, clinicId)),
    database
      .select({ id: services.id })
      .from(services)
      .where(and(eq(services.clinicId, clinicId), eq(services.isActive, true))),
    database
      .select({ startsAt: appointments.startsAt, status: appointments.status })
      .from(appointments)
      .where(
        and(
          eq(appointments.clinicId, clinicId),
          gte(appointments.startsAt, week.from),
          lt(appointments.startsAt, week.to),
        ),
      ),
  ]);
  const active = weekRows.filter((row) => activeStatuses.includes(row.status));

  return {
    doctorCount: doctorRows.length,
    activeServiceCount: serviceRows.length,
    appointmentsToday: active.filter((row) => row.startsAt >= today.from && row.startsAt < today.to)
      .length,
    appointmentsNextSevenDays: active.length,
  };
}
