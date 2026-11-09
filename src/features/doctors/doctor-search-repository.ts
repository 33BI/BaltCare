import { and, asc, desc, eq, exists, gte, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import { getNextAvailabilityByDoctor } from "@/features/booking/availability-service";
import { euroToCents } from "@/lib/money";
import {
  doctorLanguageCodes,
  type DoctorLanguageCode,
  type SearchCriteria,
} from "@/features/search/search-criteria";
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
import type { DoctorSearchResult, DoctorSummary } from "./types";

function isDoctorLanguage(value: string): value is DoctorLanguageCode {
  return (doctorLanguageCodes as readonly string[]).includes(value);
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function likeNormalized(column: SQL | { getSQL(): SQL }, pattern: string): SQL {
  return sql`public.search_normalize(${column}) like public.search_normalize(${pattern})`;
}

function locationConditions(criteria: SearchCriteria): SQL[] {
  const conditions: SQL[] = [];
  if (criteria.country) {
    conditions.push(eq(clinics.countryCode, criteria.country));
  }
  if (criteria.city) {
    conditions.push(eq(cities.slug, criteria.city));
  }
  return conditions;
}

function textCondition(query: string): SQL {
  const pattern = `%${escapeLike(query)}%`;
  const matches = or(
    likeNormalized(doctors.displayName, pattern),
    likeNormalized(clinics.displayName, pattern),
    likeNormalized(cities.name, pattern),
    likeNormalized(sql`${specialties.localizedName}::text`, pattern),
  );
  if (!matches) {
    throw new Error("Text condition could not be built");
  }
  return matches;
}

function buildConditions(criteria: SearchCriteria): SQL[] {
  const conditions: SQL[] = [
    eq(services.isActive, true),
    ne(doctors.verificationStatus, "rejected"),
    ne(clinics.verificationStatus, "rejected"),
    ...locationConditions(criteria),
  ];

  if (criteria.specialty) {
    conditions.push(eq(specialties.slug, criteria.specialty));
  }
  if (criteria.type) {
    conditions.push(eq(services.consultationType, criteria.type));
  }
  if (criteria.minPrice !== undefined) {
    conditions.push(gte(services.priceCents, euroToCents(criteria.minPrice)));
  }
  if (criteria.maxPrice !== undefined) {
    conditions.push(lte(services.priceCents, euroToCents(criteria.maxPrice)));
  }
  if (criteria.verified) {
    conditions.push(eq(doctors.verificationStatus, "verified"));
  }
  if (criteria.language) {
    conditions.push(
      exists(
        getDatabase()
          .select({ one: sql`1` })
          .from(doctorLanguages)
          .where(
            and(
              eq(doctorLanguages.doctorId, doctors.id),
              eq(doctorLanguages.languageCode, criteria.language),
            ),
          ),
      ),
    );
  }
  if (criteria.q) {
    conditions.push(textCondition(criteria.q));
  }
  return conditions;
}

function buildOrdering(criteria: SearchCriteria): SQL[] {
  const verifiedFirst = desc(sql`(${doctors.verificationStatus} = 'verified')`);
  const byName = asc(doctors.displayName);

  if (criteria.sort === "price_asc") {
    return [asc(sql`min(${services.priceCents})`), byName];
  }
  if (criteria.sort === "price_desc") {
    return [desc(sql`min(${services.priceCents})`), byName];
  }
  if (criteria.q) {
    const similarity = desc(
      sql`public.similarity(public.search_normalize(${doctors.displayName}), public.search_normalize(${criteria.q}))`,
    );
    return [verifiedFirst, similarity, byName];
  }
  return [verifiedFirst, byName];
}

type RankedDoctor = { id: string; fromPriceCents: number };

async function hydrateSummaries(
  ranked: RankedDoctor[],
  locale: Locale,
  criteria: SearchCriteria,
): Promise<DoctorSummary[]> {
  if (ranked.length === 0) {
    return [];
  }
  const database = getDatabase();
  const ids = ranked.map((row) => row.id);
  const [doctorRows, specialtyRows, languageRows, offeringRows, nextAvailable] = await Promise.all([
    database.select().from(doctors).where(inArray(doctors.id, ids)),
    database
      .select({ doctorId: doctorSpecialties.doctorId, name: specialties.localizedName })
      .from(doctorSpecialties)
      .innerJoin(specialties, eq(specialties.id, doctorSpecialties.specialtyId))
      .where(inArray(doctorSpecialties.doctorId, ids)),
    database.select().from(doctorLanguages).where(inArray(doctorLanguages.doctorId, ids)),
    database
      .select({
        doctorId: services.doctorId,
        consultationType: services.consultationType,
        clinicSlug: clinics.slug,
        clinicName: clinics.displayName,
        countryCode: clinics.countryCode,
        cityName: cities.name,
      })
      .from(services)
      .innerJoin(clinics, eq(clinics.id, services.clinicId))
      .innerJoin(cities, eq(cities.id, clinics.cityId))
      .where(
        and(
          inArray(services.doctorId, ids),
          eq(services.isActive, true),
          ...locationConditions(criteria),
        ),
      )
      .orderBy(asc(services.priceCents)),
    getNextAvailabilityByDoctor(ids),
  ]);

  const items = ranked.flatMap((row): DoctorSummary[] => {
    const doctor = doctorRows.find((candidate) => candidate.id === row.id);
    if (!doctor) {
      return [];
    }
    const offerings = offeringRows.filter((offering) => offering.doctorId === row.id);
    const firstOffering = offerings[0];

    return [
      {
        slug: doctor.slug,
        displayName: doctor.displayName,
        professionalTitle: doctor.professionalTitle,
        specialtyNames: specialtyRows
          .filter((entry) => entry.doctorId === row.id)
          .map((entry) => entry.name[locale]),
        languages: languageRows
          .filter((entry) => entry.doctorId === row.id)
          .map((entry) => entry.languageCode)
          .filter(isDoctorLanguage),
        clinic: firstOffering
          ? {
              slug: firstOffering.clinicSlug,
              displayName: firstOffering.clinicName,
              cityName: firstOffering.cityName,
              countryCode: firstOffering.countryCode,
            }
          : null,
        consultationTypes: [...new Set(offerings.map((offering) => offering.consultationType))],
        fromPriceCents: row.fromPriceCents,
        isVerified: doctor.verificationStatus === "verified",
        isDemo: doctor.isDemo,
        nextAvailable: nextAvailable.get(row.id) ?? null,
      },
    ];
  });

  return items;
}

export async function searchDoctors(
  criteria: SearchCriteria,
  locale: Locale,
  pageSize: number,
): Promise<DoctorSearchResult> {
  const database = getDatabase();

  const ranked = await database
    .select({
      id: doctors.id,
      fromPriceCents: sql<number>`min(${services.priceCents})`.mapWith(Number),
      total: sql<number>`count(*) over()`.mapWith(Number),
    })
    .from(doctors)
    .innerJoin(services, eq(services.doctorId, doctors.id))
    .innerJoin(specialties, eq(specialties.id, services.specialtyId))
    .innerJoin(clinics, eq(clinics.id, services.clinicId))
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .where(and(...buildConditions(criteria)))
    .groupBy(doctors.id)
    .orderBy(...buildOrdering(criteria))
    .limit(pageSize)
    .offset((criteria.page - 1) * pageSize);

  const items = await hydrateSummaries(ranked, locale, criteria);

  return { items, total: ranked[0]?.total ?? 0 };
}

export async function getDoctorSummariesByIds(
  ids: string[],
  locale: Locale,
): Promise<DoctorSummary[]> {
  if (ids.length === 0) {
    return [];
  }
  const prices = await getDatabase()
    .select({
      id: services.doctorId,
      fromPriceCents: sql<number>`min(${services.priceCents})`.mapWith(Number),
    })
    .from(services)
    .where(and(inArray(services.doctorId, ids), eq(services.isActive, true)))
    .groupBy(services.doctorId);
  const ordered = ids.flatMap((id) => prices.filter((price) => price.id === id));

  return hydrateSummaries(ordered, locale, { sort: "relevance", page: 1 });
}
