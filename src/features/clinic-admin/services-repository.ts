import { and, asc, eq } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import type { ConsultationTypeValue } from "@/features/search/search-criteria";
import { getDatabase } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import {
  doctorClinics,
  doctors,
  doctorSpecialties,
  services,
  specialties,
} from "@/server/db/schema";

export type ClinicService = {
  id: string;
  doctorId: string;
  doctorName: string;
  specialtyId: string;
  specialtyName: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  consultationType: ConsultationTypeValue;
  isActive: boolean;
};

export type ServiceCreateInput = {
  doctorId: string;
  specialtyId: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  consultationType: ConsultationTypeValue;
};

export type ServiceUpdateInput = {
  name: string;
  durationMinutes: number;
  priceCents: number;
  isActive: boolean;
};

export type ServiceWriteFailure =
  "doctor_not_found" | "specialty_mismatch" | "duplicate" | "not_found";

export async function listClinicServices(
  clinicId: string,
  locale: Locale,
): Promise<ClinicService[]> {
  const rows = await getDatabase()
    .select({
      id: services.id,
      doctorId: doctors.id,
      doctorName: doctors.displayName,
      specialtyId: specialties.id,
      specialtyName: specialties.localizedName,
      name: services.name,
      durationMinutes: services.durationMinutes,
      priceCents: services.priceCents,
      consultationType: services.consultationType,
      isActive: services.isActive,
    })
    .from(services)
    .innerJoin(doctors, eq(doctors.id, services.doctorId))
    .innerJoin(specialties, eq(specialties.id, services.specialtyId))
    .where(eq(services.clinicId, clinicId))
    .orderBy(asc(doctors.displayName), asc(services.priceCents));

  return rows.map((row) => ({ ...row, specialtyName: row.specialtyName[locale] }));
}

export async function createClinicService(
  clinicId: string,
  input: ServiceCreateInput,
): Promise<{ ok: true } | { ok: false; reason: ServiceWriteFailure }> {
  try {
    return await getDatabase().transaction(async (transaction) => {
      const [link] = await transaction
        .select({ doctorId: doctorClinics.doctorId })
        .from(doctorClinics)
        .where(
          and(eq(doctorClinics.clinicId, clinicId), eq(doctorClinics.doctorId, input.doctorId)),
        );
      if (!link) {
        return { ok: false, reason: "doctor_not_found" } as const;
      }
      const [specialty] = await transaction
        .select({ specialtyId: doctorSpecialties.specialtyId })
        .from(doctorSpecialties)
        .where(
          and(
            eq(doctorSpecialties.doctorId, input.doctorId),
            eq(doctorSpecialties.specialtyId, input.specialtyId),
          ),
        );
      if (!specialty) {
        return { ok: false, reason: "specialty_mismatch" } as const;
      }
      await transaction.insert(services).values({ clinicId, ...input });
      return { ok: true } as const;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "duplicate" };
    }
    throw error;
  }
}

export async function updateClinicService(
  clinicId: string,
  serviceId: string,
  input: ServiceUpdateInput,
): Promise<{ ok: true } | { ok: false; reason: "not_found" }> {
  const updated = await getDatabase()
    .update(services)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(services.id, serviceId), eq(services.clinicId, clinicId)))
    .returning({ id: services.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "not_found" };
}
