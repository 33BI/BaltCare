import { asc, eq } from "drizzle-orm";
import type { CountryCode } from "@/lib/countries";
import type { LocalizedText } from "@/server/db/schema/reference";
import { getDatabase } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { recordAudit } from "@/server/audit/audit";
import { cities, specialties } from "@/server/db/schema";

export type AdminSpecialty = {
  id: string;
  slug: string;
  names: LocalizedText;
  sortOrder: number;
};

export type AdminCity = {
  id: string;
  slug: string;
  name: string;
  countryCode: CountryCode;
  latitude: number;
  longitude: number;
};

export type CatalogFailure = "not_found" | "slug_taken";

export type CatalogResult = { ok: true } | { ok: false; reason: CatalogFailure };

export async function listAdminSpecialties(): Promise<AdminSpecialty[]> {
  const rows = await getDatabase()
    .select()
    .from(specialties)
    .orderBy(asc(specialties.sortOrder), asc(specialties.slug));
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    names: row.localizedName,
    sortOrder: row.sortOrder,
  }));
}

export async function createSpecialty(input: {
  adminId: string;
  slug: string;
  names: LocalizedText;
  sortOrder: number;
}): Promise<CatalogResult> {
  try {
    await getDatabase().transaction(async (transaction) => {
      const [created] = await transaction
        .insert(specialties)
        .values({ slug: input.slug, localizedName: input.names, sortOrder: input.sortOrder })
        .returning({ id: specialties.id });
      await recordAudit(transaction, {
        actorId: input.adminId,
        action: "specialty.created",
        resourceType: "specialty",
        resourceId: created?.id ?? input.slug,
        metadata: { slug: input.slug },
      });
    });
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "slug_taken" };
    }
    throw error;
  }
}

export async function updateSpecialty(input: {
  adminId: string;
  id: string;
  names: LocalizedText;
  sortOrder: number;
}): Promise<CatalogResult> {
  return getDatabase().transaction(async (transaction) => {
    const updated = await transaction
      .update(specialties)
      .set({ localizedName: input.names, sortOrder: input.sortOrder })
      .where(eq(specialties.id, input.id))
      .returning({ slug: specialties.slug });
    if (updated.length === 0) {
      return { ok: false, reason: "not_found" } as const;
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "specialty.updated",
      resourceType: "specialty",
      resourceId: input.id,
      metadata: { slug: updated[0]?.slug ?? null },
    });
    return { ok: true } as const;
  });
}

export async function listAdminCities(): Promise<AdminCity[]> {
  return getDatabase()
    .select({
      id: cities.id,
      slug: cities.slug,
      name: cities.name,
      countryCode: cities.countryCode,
      latitude: cities.latitude,
      longitude: cities.longitude,
    })
    .from(cities)
    .orderBy(asc(cities.countryCode), asc(cities.name));
}

export async function createCity(input: {
  adminId: string;
  countryCode: CountryCode;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
}): Promise<CatalogResult> {
  try {
    await getDatabase().transaction(async (transaction) => {
      const [created] = await transaction
        .insert(cities)
        .values({
          countryCode: input.countryCode,
          slug: input.slug,
          name: input.name,
          latitude: input.latitude,
          longitude: input.longitude,
        })
        .returning({ id: cities.id });
      await recordAudit(transaction, {
        actorId: input.adminId,
        action: "city.created",
        resourceType: "city",
        resourceId: created?.id ?? input.slug,
        metadata: { slug: input.slug, country: input.countryCode },
      });
    });
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "slug_taken" };
    }
    throw error;
  }
}

export async function updateCity(input: {
  adminId: string;
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}): Promise<CatalogResult> {
  return getDatabase().transaction(async (transaction) => {
    const updated = await transaction
      .update(cities)
      .set({ name: input.name, latitude: input.latitude, longitude: input.longitude })
      .where(eq(cities.id, input.id))
      .returning({ slug: cities.slug });
    if (updated.length === 0) {
      return { ok: false, reason: "not_found" } as const;
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "city.updated",
      resourceType: "city",
      resourceId: input.id,
      metadata: { slug: updated[0]?.slug ?? null },
    });
    return { ok: true } as const;
  });
}
