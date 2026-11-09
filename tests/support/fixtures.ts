import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import {
  availabilityRules,
  cities,
  clinics,
  doctorClinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  patientProfiles,
  services,
  specialties,
  user,
} from "@/server/db/schema";

export type BookableDoctor = {
  doctorId: string;
  clinicId: string;
  serviceId: string;
  slug: string;
};

type DoctorOptions = {
  durationMinutes?: number;
  priceCents?: number;
  countryCode?: "LV" | "LT" | "EE";
  citySlug?: string;
};

export const fixtureDoctorPrefix = "it-doctor-";
export const fixtureClinicPrefix = "it-clinic-";
export const fixtureUserPrefix = "it-patient-";

export async function createBookableDoctor(options: DoctorOptions = {}): Promise<BookableDoctor> {
  const database = getDatabase();
  const countryCode = options.countryCode ?? "LV";
  const citySlug = options.citySlug ?? "riga";
  const token = randomUUID().slice(0, 8);

  const [city] = await database.select().from(cities).where(eq(cities.slug, citySlug));
  const [specialty] = await database
    .select()
    .from(specialties)
    .where(eq(specialties.slug, "primary-care"));
  if (!city || !specialty) {
    throw new Error("Reference data is missing; seed the database first");
  }

  const [clinic] = await database
    .insert(clinics)
    .values({
      slug: `${fixtureClinicPrefix}${token}`,
      legalName: `Integration clinic ${token}`,
      displayName: `Integration clinic ${token}`,
      countryCode,
      cityId: city.id,
      address: "Test iela 1",
      latitude: 56.95,
      longitude: 24.1,
      isDemo: true,
    })
    .returning();
  const [doctor] = await database
    .insert(doctors)
    .values({
      slug: `${fixtureDoctorPrefix}${token}`,
      displayName: `Dr. Integration ${token}`,
      professionalTitle: "Primary care physician",
      isDemo: true,
    })
    .returning();
  if (!clinic || !doctor) {
    throw new Error("Fixture rows were not created");
  }

  const [service] = await database
    .insert(services)
    .values({
      clinicId: clinic.id,
      doctorId: doctor.id,
      specialtyId: specialty.id,
      name: "Consultation",
      durationMinutes: options.durationMinutes ?? 30,
      priceCents: options.priceCents ?? 4000,
      consultationType: "in_person",
    })
    .returning();
  if (!service) {
    throw new Error("Fixture service was not created");
  }

  await database.insert(doctorClinics).values({ doctorId: doctor.id, clinicId: clinic.id });
  await database
    .insert(doctorSpecialties)
    .values({ doctorId: doctor.id, specialtyId: specialty.id });
  await database.insert(doctorLanguages).values({ doctorId: doctor.id, languageCode: "en" });
  await database.insert(availabilityRules).values(
    [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
      doctorId: doctor.id,
      clinicId: clinic.id,
      weekday,
      startTime: "09:00",
      endTime: "17:00",
      effectiveFrom: "2020-01-01",
    })),
  );

  return { doctorId: doctor.id, clinicId: clinic.id, serviceId: service.id, slug: doctor.slug };
}

export async function createPatient(): Promise<{ userId: string; patientId: string }> {
  const database = getDatabase();
  const userId = `${fixtureUserPrefix}${randomUUID()}`;
  await database.insert(user).values({
    id: userId,
    name: "Integration Patient",
    email: `${userId}@example.com`,
    emailVerified: true,
  });
  const [profile] = await database.insert(patientProfiles).values({ userId }).returning();
  if (!profile) {
    throw new Error("Patient profile was not created");
  }
  return { userId, patientId: profile.id };
}

export async function removeFixtures(): Promise<void> {
  const database = getDatabase();
  await database.delete(user).where(like(user.id, `${fixtureUserPrefix}%`));
  await database.delete(doctors).where(like(doctors.slug, `${fixtureDoctorPrefix}%`));
  await database.delete(clinics).where(like(clinics.slug, `${fixtureClinicPrefix}%`));
}
