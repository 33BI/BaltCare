import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/routing";
import { getDatabase } from "@/server/db/client";
import { clinicMembers, clinics, countries, user as userTable } from "@/server/db/schema";
import { getCurrentUser, redirectToLogin, type CurrentUser } from "@/server/auth/session";

export type ClinicAccess = {
  clinicId: string;
  slug: string;
  displayName: string;
  timeZone: string;
  verificationStatus: "pending" | "verified" | "rejected";
  userId: string;
};

export type ClinicMembershipSummary = { slug: string; displayName: string };

const accessColumns = {
  clinicId: clinics.id,
  slug: clinics.slug,
  displayName: clinics.displayName,
  timeZone: countries.timeZone,
  verificationStatus: clinics.verificationStatus,
  userId: clinicMembers.userId,
};

export async function findClinicAccess(
  userId: string,
  clinicSlug: string,
): Promise<ClinicAccess | null> {
  const [row] = await getDatabase()
    .select(accessColumns)
    .from(clinicMembers)
    .innerJoin(clinics, eq(clinics.id, clinicMembers.clinicId))
    .innerJoin(countries, eq(countries.code, clinics.countryCode))
    .where(and(eq(clinicMembers.userId, userId), eq(clinics.slug, clinicSlug)))
    .limit(1);
  return row ?? null;
}

export async function listClinicMemberships(userId: string): Promise<ClinicMembershipSummary[]> {
  return getDatabase()
    .select({ slug: clinics.slug, displayName: clinics.displayName })
    .from(clinicMembers)
    .innerJoin(clinics, eq(clinics.id, clinicMembers.clinicId))
    .where(eq(clinicMembers.userId, userId))
    .orderBy(asc(clinics.displayName));
}

export async function requireClinicAccess(
  locale: Locale,
  clinicSlug: string,
): Promise<{ user: CurrentUser; clinic: ClinicAccess }> {
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale, `/clinic/${clinicSlug}`);
  }
  if (user.role !== "clinic_admin") {
    return notFound();
  }
  const clinic = await findClinicAccess(user.id, clinicSlug);
  if (!clinic) {
    return notFound();
  }
  return { user, clinic };
}

export type ClinicMember = { name: string; email: string };

export async function listClinicMembers(clinicId: string): Promise<ClinicMember[]> {
  return getDatabase()
    .select({ name: userTable.name, email: userTable.email })
    .from(clinicMembers)
    .innerJoin(userTable, eq(userTable.id, clinicMembers.userId))
    .where(eq(clinicMembers.clinicId, clinicId))
    .orderBy(asc(userTable.name));
}
