import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import type { CountryCode } from "@/lib/countries";
import { getDatabase } from "@/server/db/client";
import { cities, doctors, favorites, patientProfiles, user } from "@/server/db/schema";

export type ProfileUpdate = {
  name: string;
  phone: string | null;
  preferredLanguage: Locale;
  country: CountryCode | null;
  preferredCitySlug: string | null;
};

export async function ensurePatientProfileId(userId: string): Promise<string> {
  const database = getDatabase();
  await database.insert(patientProfiles).values({ userId }).onConflictDoNothing();
  const [profile] = await database
    .select({ id: patientProfiles.id })
    .from(patientProfiles)
    .where(eq(patientProfiles.userId, userId))
    .limit(1);
  if (!profile) {
    throw new Error("Patient profile could not be created");
  }
  return profile.id;
}

export async function findPreferredCitySlug(userId: string): Promise<string | null> {
  const [row] = await getDatabase()
    .select({ slug: cities.slug })
    .from(patientProfiles)
    .innerJoin(cities, eq(cities.id, patientProfiles.preferredCityId))
    .where(eq(patientProfiles.userId, userId))
    .limit(1);
  return row?.slug ?? null;
}

export async function updatePatientProfile(
  userId: string,
  update: ProfileUpdate,
): Promise<boolean> {
  const database = getDatabase();
  return database.transaction(async (transaction) => {
    let cityId: string | null = null;
    if (update.preferredCitySlug) {
      const [city] = await transaction
        .select({ id: cities.id })
        .from(cities)
        .where(eq(cities.slug, update.preferredCitySlug))
        .limit(1);
      if (!city) {
        return false;
      }
      cityId = city.id;
    }

    await transaction
      .update(user)
      .set({
        name: update.name,
        phone: update.phone,
        preferredLanguage: update.preferredLanguage,
        country: update.country,
        updatedAt: sql`now()`,
      })
      .where(eq(user.id, userId));
    await transaction
      .insert(patientProfiles)
      .values({ userId, preferredCityId: cityId })
      .onConflictDoUpdate({
        target: patientProfiles.userId,
        set: { preferredCityId: cityId, updatedAt: sql`now()` },
      });
    return true;
  });
}

export async function findPublicDoctorId(slug: string): Promise<string | null> {
  const [doctor] = await getDatabase()
    .select({ id: doctors.id })
    .from(doctors)
    .where(and(eq(doctors.slug, slug), ne(doctors.verificationStatus, "rejected")))
    .limit(1);
  return doctor?.id ?? null;
}

export async function toggleFavoriteRow(patientId: string, doctorId: string): Promise<boolean> {
  return getDatabase().transaction(async (transaction) => {
    const removed = await transaction
      .delete(favorites)
      .where(and(eq(favorites.patientId, patientId), eq(favorites.doctorId, doctorId)))
      .returning({ id: favorites.id });
    if (removed.length > 0) {
      return false;
    }
    await transaction.insert(favorites).values({ patientId, doctorId }).onConflictDoNothing();
    return true;
  });
}

export async function listFavoriteDoctorIds(userId: string): Promise<string[]> {
  const rows = await getDatabase()
    .select({ doctorId: favorites.doctorId })
    .from(favorites)
    .innerJoin(patientProfiles, eq(patientProfiles.id, favorites.patientId))
    .where(eq(patientProfiles.userId, userId))
    .orderBy(desc(favorites.createdAt));
  return rows.map((row) => row.doctorId);
}

export async function listFavoriteDoctorSlugs(userId: string): Promise<string[]> {
  const rows = await getDatabase()
    .select({ slug: doctors.slug })
    .from(favorites)
    .innerJoin(patientProfiles, eq(patientProfiles.id, favorites.patientId))
    .innerJoin(doctors, eq(doctors.id, favorites.doctorId))
    .where(eq(patientProfiles.userId, userId));
  return rows.map((row) => row.slug);
}
