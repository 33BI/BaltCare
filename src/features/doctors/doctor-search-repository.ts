import { and, asc, desc, eq, exists, gte, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";
import {
  getEarliestSlots,
  getNextAvailabilityByDoctor,
  type BatchOffering,
} from "@/features/booking/availability-service";
import type { NextAvailability } from "@/features/booking/types";
import { getRatingSummaries } from "@/features/reviews/review-repository";
import { euroToCents } from "@/lib/money";
import {
  doctorLanguageCodes,
  type DoctorLanguageCode,
  type SearchCriteria,
} from "@/features/search/search-criteria";
import { getDatabase } from "@/server/db/client";
import {
  cities,
  clinicInsurers,
  clinics,
  doctorLanguages,
  doctors,
  doctorSpecialties,
  insurers,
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

const wordBoundaries = [" ", '"', "-", ",", "/", "("] as const;

function wordStartPatterns(query: string): string[] {
  const escaped = escapeLike(query);
  return [`${escaped}%`, ...wordBoundaries.map((boundary) => `%${boundary}${escaped}%`)];
}

function textCondition(query: string): SQL {
  const patterns = wordStartPatterns(query);
  const columns = [
    doctors.displayName,
    clinics.displayName,
    cities.name,
    sql`${specialties.localizedName}::text`,
  ];
  const matches = or(
    ...columns.flatMap((column) => patterns.map((pattern) => likeNormalized(column, pattern))),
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
  if (criteria.insurer) {
    conditions.push(
      exists(
        getDatabase()
          .select({ one: sql`1` })
          .from(clinicInsurers)
          .innerJoin(insurers, eq(insurers.id, clinicInsurers.insurerId))
          .where(
            and(
              eq(clinicInsurers.clinicId, clinics.id),
              eq(insurers.slug, criteria.insurer),
              eq(insurers.isActive, true),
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
  availabilityOverride?: Map<string, NextAvailability>,
): Promise<DoctorSummary[]> {
  if (ranked.length === 0) {
    return [];
  }
  const database = getDatabase();
  const ids = ranked.map((row) => row.id);
  const [doctorRows, specialtyRows, languageRows, offeringRows, nextAvailable, ratings] =
    await Promise.all([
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
          latitude: clinics.latitude,
          longitude: clinics.longitude,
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
      getRatingSummaries(ids),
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
              latitude: firstOffering.latitude,
              longitude: firstOffering.longitude,
            }
          : null,
        consultationTypes: [...new Set(offerings.map((offering) => offering.consultationType))],
        fromPriceCents: row.fromPriceCents,
        isVerified: doctor.verificationStatus === "verified",
        isDemo: doctor.isDemo,
        nextAvailable: availabilityOverride?.get(row.id) ?? nextAvailable.get(row.id) ?? null,
        rating: ratings.get(row.id) ?? null,
      },
    ];
  });

  return items;
}

const availabilityCandidateLimit = 300;

function offeringMatches(criteria: SearchCriteria, offering: BatchOffering): boolean {
  return (
    (!criteria.country || offering.countryCode === criteria.country) &&
    (!criteria.city || offering.citySlug === criteria.city) &&
    (!criteria.specialty || offering.specialtySlug === criteria.specialty) &&
    (!criteria.type || offering.consultationType === criteria.type) &&
    (criteria.minPrice === undefined || offering.priceCents >= euroToCents(criteria.minPrice)) &&
    (criteria.maxPrice === undefined || offering.priceCents <= euroToCents(criteria.maxPrice))
  );
}

function rankedQuery(criteria: SearchCriteria) {
  return getDatabase()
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
    .orderBy(...buildOrdering(criteria));
}

async function searchByAvailability(
  criteria: SearchCriteria,
  locale: Locale,
  pageSize: number,
): Promise<DoctorSearchResult> {
  const candidates = await rankedQuery(criteria).limit(availabilityCandidateLimit);
  const availability = await getEarliestSlots(
    candidates.map((candidate) => candidate.id),
    { dateKey: criteria.date, accepts: (offering) => offeringMatches(criteria, offering) },
  );

  const eligible = candidates.filter(
    (candidate) => !criteria.date || availability.has(candidate.id),
  );
  if (criteria.sort === "availability") {
    const timeOf = (id: string) =>
      availability.get(id)?.startsAt.getTime() ?? Number.MAX_SAFE_INTEGER;
    eligible.sort((first, second) => timeOf(first.id) - timeOf(second.id));
  }
  const start = (criteria.page - 1) * pageSize;
  const pageRows = eligible.slice(start, start + pageSize);
  const items = await hydrateSummaries(pageRows, locale, criteria, availability);

  return { items, total: eligible.length };
}

export async function searchDoctors(
  criteria: SearchCriteria,
  locale: Locale,
  pageSize: number,
): Promise<DoctorSearchResult> {
  if (criteria.date || criteria.sort === "availability") {
    return searchByAvailability(criteria, locale, pageSize);
  }
  const ranked = await rankedQuery(criteria)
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
