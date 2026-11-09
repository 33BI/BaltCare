import { asc } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import type { SpecialtySummary } from "@/features/doctors/types";
import { getDatabase } from "@/server/db/client";
import { cities, specialties } from "@/server/db/schema";

export async function listSpecialties(locale: Locale): Promise<SpecialtySummary[]> {
  const rows = await getDatabase()
    .select({ id: specialties.id, slug: specialties.slug, name: specialties.localizedName })
    .from(specialties)
    .orderBy(asc(specialties.sortOrder));

  return rows.map((row) => ({ id: row.id, slug: row.slug, name: row.name[locale] }));
}

export async function listCities(): Promise<{ slug: string; name: string; countryCode: string }[]> {
  return getDatabase()
    .select({ slug: cities.slug, name: cities.name, countryCode: cities.countryCode })
    .from(cities)
    .orderBy(asc(cities.countryCode), asc(cities.name));
}
