import { z } from "zod";
import { parseDateKey } from "@/features/booking/time-zone";
import { countryCodes } from "@/lib/countries";

export const doctorLanguageCodes = ["en", "lv", "lt", "et", "ru"] as const;
export const consultationTypes = ["in_person", "video"] as const;
export const sortOptions = ["relevance", "price_asc", "price_desc", "availability"] as const;

export type DoctorLanguageCode = (typeof doctorLanguageCodes)[number];
export type ConsultationTypeValue = (typeof consultationTypes)[number];
export type SortOption = (typeof sortOptions)[number];

export const searchPageSize = 10;

const slug = z.string().regex(/^[a-z0-9-]{1,60}$/);

function optionalField<Schema extends z.ZodType>(schema: Schema) {
  return z
    .preprocess((value) => (value === "" ? undefined : value), schema.optional())
    .catch(undefined);
}

const searchParamsSchema = z.object({
  q: optionalField(z.string().trim().min(1).max(80)),
  country: optionalField(z.enum(countryCodes)),
  city: optionalField(slug),
  specialty: optionalField(slug),
  language: optionalField(z.enum(doctorLanguageCodes)),
  type: optionalField(z.enum(consultationTypes)),
  minPrice: optionalField(z.coerce.number().int().min(0).max(10000)),
  maxPrice: optionalField(z.coerce.number().int().min(0).max(10000)),
  verified: optionalField(z.literal("1")),
  insurer: optionalField(slug),
  date: optionalField(z.string().refine((value) => parseDateKey(value) !== null)),
  sort: z.enum(sortOptions).catch("relevance"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export type SearchCriteria = z.infer<typeof searchParamsSchema>;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function parseSearchCriteria(raw: RawSearchParams): SearchCriteria {
  const firstValues = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const criteria = searchParamsSchema.parse(firstValues);

  if (
    criteria.minPrice !== undefined &&
    criteria.maxPrice !== undefined &&
    criteria.minPrice > criteria.maxPrice
  ) {
    return { ...criteria, minPrice: criteria.maxPrice, maxPrice: criteria.minPrice };
  }
  return criteria;
}

export function hasActiveFilters(criteria: SearchCriteria): boolean {
  return Boolean(
    criteria.q ??
    criteria.country ??
    criteria.city ??
    criteria.specialty ??
    criteria.language ??
    criteria.type ??
    criteria.minPrice ??
    criteria.maxPrice ??
    criteria.verified ??
    criteria.insurer ??
    criteria.date,
  );
}

export function toQueryString(criteria: Partial<SearchCriteria>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(criteria)) {
    if (value === undefined || value === "" || (key === "page" && value === 1)) {
      continue;
    }
    if (key === "sort" && value === "relevance") {
      continue;
    }
    params.set(key, String(value));
  }
  return params.toString();
}
