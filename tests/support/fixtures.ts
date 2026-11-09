import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { getServiceAvailability } from "@/features/booking/availability-service";
import { bookAppointment } from "@/features/booking/booking-service";
import { getDatabase } from "@/server/db/client";
import {
  appointments,
  availabilityRules,
  cities,
  clinicMembers,
  clinics,
  doctorClinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  insurers,
  cities as cityTable,
  patientProfiles,
  reviews,
  services,
  session as sessions,
  specialties,
  user,
} from "@/server/db/schema";

export type BookableDoctor = {
  doctorId: string;
  clinicId: string;
  clinicSlug: string;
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

  return {
    doctorId: doctor.id,
    clinicId: clinic.id,
    clinicSlug: clinic.slug,
    serviceId: service.id,
    slug: doctor.slug,
  };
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

export async function createClinicAdmin(clinicId: string): Promise<{ userId: string }> {
  const database = getDatabase();
  const userId = `${fixtureUserPrefix}${randomUUID()}`;
  await database.insert(user).values({
    id: userId,
    name: "Integration Clinic Admin",
    email: `${userId}@example.com`,
    emailVerified: true,
    role: "clinic_admin",
  });
  await database.insert(clinicMembers).values({ clinicId, userId, role: "admin" });
  return { userId };
}

export async function createPlatformAdmin(): Promise<{ userId: string }> {
  const userId = `${fixtureUserPrefix}${randomUUID()}`;
  await getDatabase()
    .insert(user)
    .values({
      id: userId,
      name: "Integration Platform Admin",
      email: `${userId}@example.com`,
      emailVerified: true,
      role: "platform_admin",
      twoFactorEnabled: true,
    });
  return { userId };
}

export async function removeFixtures(): Promise<void> {
  const database = getDatabase();
  await database.delete(user).where(like(user.id, `${fixtureUserPrefix}%`));
  await database.delete(doctors).where(like(doctors.slug, `${fixtureDoctorPrefix}%`));
  await database.delete(clinics).where(like(clinics.slug, `${fixtureClinicPrefix}%`));
  await database.delete(insurers).where(like(insurers.slug, `${fixtureInsurerPrefix}%`));
}

export async function grantClinicAdminByEmail(email: string, clinicId: string): Promise<void> {
  const database = getDatabase();
  const [account] = await database.select().from(user).where(eq(user.email, email));
  if (!account) {
    throw new Error("Account not found");
  }
  await database.update(user).set({ role: "clinic_admin" }).where(eq(user.id, account.id));
  await database.insert(clinicMembers).values({ clinicId, userId: account.id, role: "admin" });
}

export async function bookFarSlot(
  doctor: BookableDoctor,
): Promise<{ appointmentId: string; startsAt: Date }> {
  const patient = await createPatient();
  const availability = await getServiceAvailability(doctor.serviceId);
  const threshold = Date.now() + 30 * 3_600_000;
  const slot = availability?.days
    .flatMap((day) => day.slots)
    .find((candidate) => candidate.startsAt.getTime() >= threshold);
  if (!slot) {
    throw new Error("No slot available");
  }
  const result = await bookAppointment({
    userId: patient.userId,
    serviceId: doctor.serviceId,
    startsAt: slot.startsAt,
    idempotencyKey: randomUUID(),
  });
  if (!result.ok) {
    throw new Error("Booking failed");
  }
  return { appointmentId: result.value.appointmentId, startsAt: slot.startsAt };
}

export async function insertPastAppointment(doctor: BookableDoctor): Promise<string> {
  const patient = await createPatient();
  const startsAt = new Date(Date.now() - 3 * 3_600_000);
  const [row] = await getDatabase()
    .insert(appointments)
    .values({
      patientId: patient.patientId,
      doctorId: doctor.doctorId,
      clinicId: doctor.clinicId,
      serviceId: doctor.serviceId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60_000),
      consultationType: "in_person",
      priceCents: 4000,
      idempotencyKey: randomUUID(),
    })
    .returning();
  return row?.id ?? "";
}

export async function grantPlatformAdminByEmail(
  email: string,
  twoFactorEnabled: boolean,
): Promise<void> {
  const database = getDatabase();
  const [account] = await database.select().from(user).where(eq(user.email, email));
  if (!account) {
    throw new Error("Account not found");
  }
  await database
    .update(user)
    .set({ role: "platform_admin", twoFactorEnabled })
    .where(eq(user.id, account.id));
}

export async function insertPendingReview(doctor: BookableDoctor, text: string): Promise<string> {
  const appointmentId = await insertPastAppointment(doctor);
  const [appointment] = await getDatabase()
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId));
  const [review] = await getDatabase()
    .insert(reviews)
    .values({
      appointmentId,
      patientId: appointment?.patientId ?? "",
      doctorId: doctor.doctorId,
      rating: 4,
      reviewText: text,
    })
    .returning();
  return review?.id ?? "";
}

export async function removeCatalogFixtures(): Promise<void> {
  const database = getDatabase();
  await database.delete(specialties).where(like(specialties.slug, "e2e-%"));
  await database.delete(cityTable).where(like(cityTable.slug, "e2e-%"));
}

export async function insertAppointmentAt(
  doctor: BookableDoctor,
  startsAt: Date,
  status: "pending" | "confirmed" | "completed",
): Promise<{ appointmentId: string; userId: string }> {
  const patient = await createPatient();
  const [row] = await getDatabase()
    .insert(appointments)
    .values({
      patientId: patient.patientId,
      doctorId: doctor.doctorId,
      clinicId: doctor.clinicId,
      serviceId: doctor.serviceId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60_000),
      status,
      consultationType: "in_person",
      priceCents: 4000,
      idempotencyKey: randomUUID(),
    })
    .returning();
  return { appointmentId: row?.id ?? "", userId: patient.userId };
}

export const fixtureInsurerPrefix = "it-insurer-";

export async function createInsurerFixture(): Promise<{ id: string; slug: string }> {
  const slug = `${fixtureInsurerPrefix}${randomUUID().slice(0, 8)}`;
  const [row] = await getDatabase()
    .insert(insurers)
    .values({ slug, name: `Integration insurer ${slug}`, isDemo: true })
    .returning();
  return { id: row?.id ?? "", slug };
}

export async function insertAppointmentForEmail(
  doctor: BookableDoctor,
  email: string,
  startsAt: Date,
  status: "pending" | "confirmed" | "completed",
): Promise<string> {
  const database = getDatabase();
  const [account] = await database.select().from(user).where(eq(user.email, email));
  if (!account) {
    throw new Error("Account not found");
  }
  const [profile] = await database
    .select()
    .from(patientProfiles)
    .where(eq(patientProfiles.userId, account.id));
  if (!profile) {
    throw new Error("Patient profile not found");
  }
  const [row] = await database
    .insert(appointments)
    .values({
      patientId: profile.id,
      doctorId: doctor.doctorId,
      clinicId: doctor.clinicId,
      serviceId: doctor.serviceId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60_000),
      status,
      consultationType: "in_person",
      priceCents: 4000,
      idempotencyKey: randomUUID(),
    })
    .returning();
  return row?.id ?? "";
}

export async function ageSessions(email: string, hours: number): Promise<void> {
  const database = getDatabase();
  const [account] = await database.select().from(user).where(eq(user.email, email));
  if (!account) {
    throw new Error("Account not found");
  }
  await database
    .update(sessions)
    .set({ createdAt: new Date(Date.now() - hours * 3_600_000) })
    .where(eq(sessions.userId, account.id));
}
