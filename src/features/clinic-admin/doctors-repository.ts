import { randomUUID } from "node:crypto";
import { and, eq, inArray, ne } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import { slugify } from "@/lib/slug";
import { doctorLanguageCodes, type DoctorLanguageCode } from "@/features/search/search-criteria";
import { getDatabase, type Database } from "@/server/db/client";
import {
  doctorClinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  specialties,
} from "@/server/db/schema";

export type DoctorInput = {
  displayName: string;
  professionalTitle: string;
  yearsOfExperience: number | null;
  biography: string;
  specialtyIds: string[];
  languages: DoctorLanguageCode[];
};

export type ClinicDoctor = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitle: string;
  yearsOfExperience: number | null;
  biography: string;
  specialtyIds: string[];
  specialtyNames: string[];
  languages: DoctorLanguageCode[];
  isShared: boolean;
  verificationStatus: "pending" | "verified" | "rejected";
};

export type DoctorWriteFailure = "not_found" | "shared" | "invalid_specialty";

function isDoctorLanguage(value: string): value is DoctorLanguageCode {
  return (doctorLanguageCodes as readonly string[]).includes(value);
}

export async function listClinicDoctors(clinicId: string, locale: Locale): Promise<ClinicDoctor[]> {
  const database = getDatabase();
  const linked = await database
    .select({ doctor: doctors })
    .from(doctorClinics)
    .innerJoin(doctors, eq(doctors.id, doctorClinics.doctorId))
    .where(eq(doctorClinics.clinicId, clinicId))
    .orderBy(doctors.displayName);
  const ids = linked.map((row) => row.doctor.id);
  if (ids.length === 0) {
    return [];
  }

  const [specialtyRows, languageRows, otherClinicRows] = await Promise.all([
    database
      .select({
        doctorId: doctorSpecialties.doctorId,
        id: specialties.id,
        name: specialties.localizedName,
      })
      .from(doctorSpecialties)
      .innerJoin(specialties, eq(specialties.id, doctorSpecialties.specialtyId))
      .where(inArray(doctorSpecialties.doctorId, ids)),
    database.select().from(doctorLanguages).where(inArray(doctorLanguages.doctorId, ids)),
    database
      .select({ doctorId: doctorClinics.doctorId })
      .from(doctorClinics)
      .where(and(inArray(doctorClinics.doctorId, ids), ne(doctorClinics.clinicId, clinicId))),
  ]);
  const shared = new Set(otherClinicRows.map((row) => row.doctorId));

  return linked.map(({ doctor }) => {
    const own = specialtyRows.filter((row) => row.doctorId === doctor.id);
    return {
      id: doctor.id,
      slug: doctor.slug,
      displayName: doctor.displayName,
      professionalTitle: doctor.professionalTitle,
      yearsOfExperience: doctor.yearsOfExperience,
      biography:
        doctor.biography[locale] ?? doctor.biography.en ?? Object.values(doctor.biography)[0] ?? "",
      specialtyIds: own.map((row) => row.id),
      specialtyNames: own.map((row) => row.name[locale]),
      languages: languageRows
        .filter((row) => row.doctorId === doctor.id)
        .map((row) => row.languageCode)
        .filter(isDoctorLanguage),
      isShared: shared.has(doctor.id),
      verificationStatus: doctor.verificationStatus,
    };
  });
}

export async function getClinicDoctor(
  clinicId: string,
  doctorId: string,
  locale: Locale,
): Promise<ClinicDoctor | null> {
  const all = await listClinicDoctors(clinicId, locale);
  return all.find((doctor) => doctor.id === doctorId) ?? null;
}

async function allSpecialtiesExist(
  executor: Pick<Database, "select">,
  specialtyIds: string[],
): Promise<boolean> {
  const rows = await executor
    .select({ id: specialties.id })
    .from(specialties)
    .where(inArray(specialties.id, specialtyIds));
  return rows.length === new Set(specialtyIds).size;
}

export async function createClinicDoctor(
  clinicId: string,
  input: DoctorInput,
  locale: Locale,
): Promise<{ ok: true; doctorId: string } | { ok: false; reason: "invalid_specialty" }> {
  return getDatabase().transaction(async (transaction) => {
    if (!(await allSpecialtiesExist(transaction, input.specialtyIds))) {
      return { ok: false, reason: "invalid_specialty" } as const;
    }
    const [doctor] = await transaction
      .insert(doctors)
      .values({
        slug: `${slugify(input.displayName) || "doctor"}-${randomUUID().slice(0, 6)}`,
        displayName: input.displayName,
        professionalTitle: input.professionalTitle,
        yearsOfExperience: input.yearsOfExperience,
        biography: input.biography === "" ? {} : { [locale]: input.biography },
      })
      .returning({ id: doctors.id });
    if (!doctor) {
      throw new Error("Doctor was not persisted");
    }
    await transaction.insert(doctorClinics).values({ doctorId: doctor.id, clinicId });
    await transaction.insert(doctorSpecialties).values(
      [...new Set(input.specialtyIds)].map((specialtyId) => ({
        doctorId: doctor.id,
        specialtyId,
      })),
    );
    await transaction.insert(doctorLanguages).values(
      [...new Set(input.languages)].map((languageCode) => ({
        doctorId: doctor.id,
        languageCode,
      })),
    );
    return { ok: true, doctorId: doctor.id } as const;
  });
}

export async function updateClinicDoctor(
  clinicId: string,
  doctorId: string,
  input: DoctorInput,
  locale: Locale,
): Promise<{ ok: true } | { ok: false; reason: DoctorWriteFailure }> {
  return getDatabase().transaction(async (transaction) => {
    const [link] = await transaction
      .select({ doctor: doctors })
      .from(doctorClinics)
      .innerJoin(doctors, eq(doctors.id, doctorClinics.doctorId))
      .where(and(eq(doctorClinics.clinicId, clinicId), eq(doctorClinics.doctorId, doctorId)))
      .for("update", { of: doctors })
      .limit(1);
    if (!link) {
      return { ok: false, reason: "not_found" } as const;
    }
    const others = await transaction
      .select({ clinicId: doctorClinics.clinicId })
      .from(doctorClinics)
      .where(and(eq(doctorClinics.doctorId, doctorId), ne(doctorClinics.clinicId, clinicId)))
      .limit(1);
    if (others.length > 0) {
      return { ok: false, reason: "shared" } as const;
    }
    if (!(await allSpecialtiesExist(transaction, input.specialtyIds))) {
      return { ok: false, reason: "invalid_specialty" } as const;
    }

    const biography = { ...link.doctor.biography };
    if (input.biography === "") {
      delete biography[locale];
    } else {
      biography[locale] = input.biography;
    }
    await transaction
      .update(doctors)
      .set({
        displayName: input.displayName,
        professionalTitle: input.professionalTitle,
        yearsOfExperience: input.yearsOfExperience,
        biography,
        updatedAt: new Date(),
      })
      .where(eq(doctors.id, doctorId));
    await transaction.delete(doctorSpecialties).where(eq(doctorSpecialties.doctorId, doctorId));
    await transaction
      .insert(doctorSpecialties)
      .values([...new Set(input.specialtyIds)].map((specialtyId) => ({ doctorId, specialtyId })));
    await transaction.delete(doctorLanguages).where(eq(doctorLanguages.doctorId, doctorId));
    await transaction
      .insert(doctorLanguages)
      .values([...new Set(input.languages)].map((languageCode) => ({ doctorId, languageCode })));
    return { ok: true } as const;
  });
}
