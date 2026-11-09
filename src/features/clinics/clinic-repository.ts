import { and, asc, eq, ne, sql } from "drizzle-orm";
import { getClinicInsurerNames } from "@/features/insurance/insurance-repository";
import { getDatabase } from "@/server/db/client";
import { cities, clinics, doctors, services } from "@/server/db/schema";
import type { ClinicProfile } from "@/features/doctors/types";

export async function getClinicProfile(slug: string): Promise<ClinicProfile | null> {
  const database = getDatabase();

  const [clinic] = await database
    .select({
      id: clinics.id,
      slug: clinics.slug,
      displayName: clinics.displayName,
      address: clinics.address,
      latitude: clinics.latitude,
      longitude: clinics.longitude,
      contactEmail: clinics.contactEmail,
      contactPhone: clinics.contactPhone,
      verificationStatus: clinics.verificationStatus,
      isDemo: clinics.isDemo,
      countryCode: clinics.countryCode,
      cityName: cities.name,
    })
    .from(clinics)
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .where(eq(clinics.slug, slug))
    .limit(1);

  if (!clinic || clinic.verificationStatus === "rejected") {
    return null;
  }

  const rows = await database
    .select({
      doctorSlug: doctors.slug,
      doctorName: doctors.displayName,
      professionalTitle: doctors.professionalTitle,
      serviceId: services.id,
      serviceName: services.name,
      durationMinutes: services.durationMinutes,
      priceCents: services.priceCents,
      consultationType: services.consultationType,
    })
    .from(services)
    .innerJoin(doctors, eq(doctors.id, services.doctorId))
    .where(and(eq(services.clinicId, clinic.id), eq(services.isActive, true)))
    .orderBy(asc(doctors.displayName), asc(services.priceCents));

  const doctorsBySlug = new Map<string, ClinicProfile["doctors"][number]>();
  for (const row of rows) {
    const doctor = doctorsBySlug.get(row.doctorSlug) ?? {
      slug: row.doctorSlug,
      displayName: row.doctorName,
      professionalTitle: row.professionalTitle,
      services: [],
    };
    doctor.services.push({
      id: row.serviceId,
      name: row.serviceName,
      durationMinutes: row.durationMinutes,
      priceCents: row.priceCents,
      consultationType: row.consultationType,
    });
    doctorsBySlug.set(row.doctorSlug, doctor);
  }

  return {
    slug: clinic.slug,
    displayName: clinic.displayName,
    cityName: clinic.cityName,
    countryCode: clinic.countryCode,
    address: clinic.address,
    insurers: (await getClinicInsurerNames([clinic.id])).get(clinic.id) ?? [],
    latitude: clinic.latitude,
    longitude: clinic.longitude,
    contactEmail: clinic.contactEmail,
    contactPhone: clinic.contactPhone,
    isVerified: clinic.verificationStatus === "verified",
    isDemo: clinic.isDemo,
    doctors: [...doctorsBySlug.values()],
  };
}

export async function listClinicSlugs(): Promise<string[]> {
  const rows = await getDatabase().select({ slug: clinics.slug }).from(clinics);
  return rows.map((row) => row.slug);
}

export type ClinicListItem = {
  slug: string;
  displayName: string;
  cityName: string;
  countryCode: ClinicProfile["countryCode"];
  isVerified: boolean;
  isDemo: boolean;
  doctorCount: number;
  fromPriceCents: number | null;
};

export async function listClinics(
  countryCode?: ClinicProfile["countryCode"],
): Promise<ClinicListItem[]> {
  const rows = await getDatabase()
    .select({
      slug: clinics.slug,
      displayName: clinics.displayName,
      cityName: cities.name,
      countryCode: clinics.countryCode,
      verificationStatus: clinics.verificationStatus,
      isDemo: clinics.isDemo,
      doctorCount: sql<number>`count(distinct ${services.doctorId})`.mapWith(Number),
      fromPriceCents: sql<number | null>`min(${services.priceCents})`,
    })
    .from(clinics)
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .leftJoin(services, and(eq(services.clinicId, clinics.id), eq(services.isActive, true)))
    .where(
      and(
        ne(clinics.verificationStatus, "rejected"),
        countryCode ? eq(clinics.countryCode, countryCode) : undefined,
      ),
    )
    .groupBy(clinics.id, cities.name)
    .orderBy(asc(cities.name), asc(clinics.displayName));

  return rows
    .filter((row) => row.doctorCount > 0)
    .map((row) => ({
      slug: row.slug,
      displayName: row.displayName,
      cityName: row.cityName,
      countryCode: row.countryCode,
      isVerified: row.verificationStatus === "verified",
      isDemo: row.isDemo,
      doctorCount: row.doctorCount,
      fromPriceCents: row.fromPriceCents === null ? null : Number(row.fromPriceCents),
    }));
}
