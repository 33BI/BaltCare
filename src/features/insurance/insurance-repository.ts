import { and, asc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { recordAudit } from "@/server/audit/audit";
import { clinicInsurers, insurers } from "@/server/db/schema";
import type { CountryCode } from "@/lib/countries";

export type InsurerOption = {
  id: string;
  slug: string;
  name: string;
  countryCode: CountryCode | null;
  isDemo: boolean;
};

export type AdminInsurer = InsurerOption & { isActive: boolean };

export async function listActiveInsurers(): Promise<InsurerOption[]> {
  return getDatabase()
    .select({
      id: insurers.id,
      slug: insurers.slug,
      name: insurers.name,
      countryCode: insurers.countryCode,
      isDemo: insurers.isDemo,
    })
    .from(insurers)
    .where(eq(insurers.isActive, true))
    .orderBy(asc(insurers.name));
}

export async function getClinicInsurerNames(clinicIds: string[]): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>();
  if (clinicIds.length === 0) {
    return result;
  }
  const rows = await getDatabase()
    .select({ clinicId: clinicInsurers.clinicId, name: insurers.name })
    .from(clinicInsurers)
    .innerJoin(insurers, eq(insurers.id, clinicInsurers.insurerId))
    .where(and(inArray(clinicInsurers.clinicId, clinicIds), eq(insurers.isActive, true)))
    .orderBy(asc(insurers.name));
  for (const row of rows) {
    result.set(row.clinicId, [...(result.get(row.clinicId) ?? []), row.name]);
  }
  return result;
}

export async function listDeclaredInsurerIds(clinicId: string): Promise<Set<string>> {
  const rows = await getDatabase()
    .select({ insurerId: clinicInsurers.insurerId })
    .from(clinicInsurers)
    .where(eq(clinicInsurers.clinicId, clinicId));
  return new Set(rows.map((row) => row.insurerId));
}

export async function setClinicInsurers(input: {
  clinicId: string;
  actorId: string;
  insurerIds: string[];
}): Promise<{ ok: true } | { ok: false; reason: "invalid_insurer" }> {
  const wanted = [...new Set(input.insurerIds)];
  return getDatabase().transaction(async (transaction) => {
    if (wanted.length > 0) {
      const valid = await transaction
        .select({ id: insurers.id })
        .from(insurers)
        .where(and(inArray(insurers.id, wanted), eq(insurers.isActive, true)));
      if (valid.length !== wanted.length) {
        return { ok: false, reason: "invalid_insurer" } as const;
      }
    }
    await transaction.delete(clinicInsurers).where(eq(clinicInsurers.clinicId, input.clinicId));
    if (wanted.length > 0) {
      await transaction
        .insert(clinicInsurers)
        .values(wanted.map((insurerId) => ({ clinicId: input.clinicId, insurerId })));
    }
    await recordAudit(transaction, {
      actorId: input.actorId,
      action: "clinic.insurers_declared",
      resourceType: "clinic",
      resourceId: input.clinicId,
      metadata: { count: wanted.length },
    });
    return { ok: true } as const;
  });
}

export async function listAllInsurers(): Promise<AdminInsurer[]> {
  return getDatabase().select().from(insurers).orderBy(asc(insurers.name));
}

export async function createInsurer(input: {
  adminId: string;
  slug: string;
  name: string;
  countryCode: CountryCode | null;
}): Promise<{ ok: true } | { ok: false; reason: "slug_taken" }> {
  try {
    await getDatabase().transaction(async (transaction) => {
      const [created] = await transaction
        .insert(insurers)
        .values({ slug: input.slug, name: input.name, countryCode: input.countryCode })
        .returning({ id: insurers.id });
      await recordAudit(transaction, {
        actorId: input.adminId,
        action: "insurer.created",
        resourceType: "insurer",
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

export async function updateInsurer(input: {
  adminId: string;
  id: string;
  name: string;
  countryCode: CountryCode | null;
  isActive: boolean;
}): Promise<{ ok: true } | { ok: false; reason: "not_found" }> {
  return getDatabase().transaction(async (transaction) => {
    const updated = await transaction
      .update(insurers)
      .set({ name: input.name, countryCode: input.countryCode, isActive: input.isActive })
      .where(eq(insurers.id, input.id))
      .returning({ slug: insurers.slug });
    if (updated.length === 0) {
      return { ok: false, reason: "not_found" } as const;
    }
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "insurer.updated",
      resourceType: "insurer",
      resourceId: input.id,
      metadata: { slug: updated[0]?.slug ?? null, active: input.isActive },
    });
    return { ok: true } as const;
  });
}
