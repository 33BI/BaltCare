import { and, asc, eq } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import { doctorLanguageCodes, type DoctorLanguageCode } from "@/features/search/search-criteria";
import { getClinicInsurerNames } from "@/features/insurance/insurance-repository";
import { getDatabase } from "@/server/db/client";
import {
  cities,
  clinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  services,
  specialties,
} from "@/server/db/schema";
import type { DoctorClinicProfile, DoctorProfile } from "./types";

function isDoctorLanguage(value: string): value is DoctorLanguageCode {
  return (doctorLanguageCodes as readonly string[]).includes(value);
}

export async function getDoctorProfile(
  slug: string,
  locale: Locale,
): Promise<DoctorProfile | null> {
  const database = getDatabase();

  const [doctor] = await database.select().from(doctors).where(eq(doctors.slug, slug)).limit(1);
  if (!doctor || doctor.verificationStatus === "rejected") {
    return null;
  }

  const [specialtyRows, languageRows, serviceRows] = await Promise.all([
    database
      .select({ slug: specialties.slug, name: specialties.localizedName })
      .from(doctorSpecialties)
      .innerJoin(specialties, eq(specialties.id, doctorSpecialties.specialtyId))
      .where(eq(doctorSpecialties.doctorId, doctor.id)),
    database.select().from(doctorLanguages).where(eq(doctorLanguages.doctorId, doctor.id)),
    database
      .select({
        serviceId: services.id,
        serviceName: services.name,
        durationMinutes: services.durationMinutes,
        priceCents: services.priceCents,
        consultationType: services.consultationType,
        clinicId: clinics.id,
        clinicSlug: clinics.slug,
        clinicName: clinics.displayName,
        address: clinics.address,
        countryCode: clinics.countryCode,
        cityName: cities.name,
      })
      .from(services)
      .innerJoin(clinics, eq(clinics.id, services.clinicId))
      .innerJoin(cities, eq(cities.id, clinics.cityId))
      .where(and(eq(services.doctorId, doctor.id), eq(services.isActive, true)))
      .orderBy(asc(clinics.displayName), asc(services.priceCents)),
  ]);

  const clinicsBySlug = new Map<string, DoctorClinicProfile>();
  for (const row of serviceRows) {
    const clinic = clinicsBySlug.get(row.clinicSlug) ?? {
      slug: row.clinicSlug,
      displayName: row.clinicName,
      cityName: row.cityName,
      countryCode: row.countryCode,
      address: row.address,
      insurers: [],
      services: [],
    };
    clinic.services.push({
      id: row.serviceId,
      name: row.serviceName,
      durationMinutes: row.durationMinutes,
      priceCents: row.priceCents,
      consultationType: row.consultationType,
    });
    clinicsBySlug.set(row.clinicSlug, clinic);
  }

  const insurerNames = await getClinicInsurerNames([
    ...new Set(serviceRows.map((row) => row.clinicId)),
  ]);
  const clinicIdBySlug = new Map(serviceRows.map((row) => [row.clinicSlug, row.clinicId]));
  for (const clinic of clinicsBySlug.values()) {
    clinic.insurers = insurerNames.get(clinicIdBySlug.get(clinic.slug) ?? "") ?? [];
  }

  return {
    id: doctor.id,
    slug: doctor.slug,
    displayName: doctor.displayName,
    professionalTitle: doctor.professionalTitle,
    biography:
      doctor.biography[locale] ?? doctor.biography.en ?? Object.values(doctor.biography)[0] ?? "",
    yearsOfExperience: doctor.yearsOfExperience,
    specialties: specialtyRows.map((row) => ({ slug: row.slug, name: row.name[locale] })),
    languages: languageRows.map((row) => row.languageCode).filter(isDoctorLanguage),
    clinics: [...clinicsBySlug.values()],
    isVerified: doctor.verificationStatus === "verified",
    isDemo: doctor.isDemo,
  };
}

export async function listDoctorSlugs(): Promise<string[]> {
  const rows = await getDatabase().select({ slug: doctors.slug }).from(doctors);
  return rows.map((row) => row.slug);
}
