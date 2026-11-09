import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { recordAudit } from "@/server/audit/audit";
import { cities, clinics, doctorClinics, doctors } from "@/server/db/schema";
import type { CountryCode } from "@/lib/countries";

export type VerificationStatus = "pending" | "verified" | "rejected";

export type ClinicVerificationRow = {
  id: string;
  slug: string;
  displayName: string;
  legalName: string;
  cityName: string;
  countryCode: CountryCode;
  status: VerificationStatus;
  note: string | null;
  isDemo: boolean;
  createdAt: Date;
};

export type DoctorVerificationRow = {
  id: string;
  slug: string;
  displayName: string;
  professionalTitle: string;
  clinicNames: string[];
  status: VerificationStatus;
  note: string | null;
  isDemo: boolean;
  createdAt: Date;
};

export type VerificationFailure = "not_found" | "unchanged" | "note_required";

export type VerificationResult = { ok: true } | { ok: false; reason: VerificationFailure };

export async function listClinicsForVerification(
  status: VerificationStatus | undefined,
  limit = 100,
): Promise<ClinicVerificationRow[]> {
  const rows = await getDatabase()
    .select({
      id: clinics.id,
      slug: clinics.slug,
      displayName: clinics.displayName,
      legalName: clinics.legalName,
      cityName: cities.name,
      countryCode: clinics.countryCode,
      status: clinics.verificationStatus,
      note: clinics.verificationNote,
      isDemo: clinics.isDemo,
      createdAt: clinics.createdAt,
    })
    .from(clinics)
    .innerJoin(cities, eq(cities.id, clinics.cityId))
    .where(status ? eq(clinics.verificationStatus, status) : undefined)
    .orderBy(asc(clinics.createdAt), asc(clinics.displayName))
    .limit(limit);
  return rows;
}

export async function listDoctorsForVerification(
  status: VerificationStatus | undefined,
  limit = 100,
): Promise<DoctorVerificationRow[]> {
  const database = getDatabase();
  const rows = await database
    .select({
      id: doctors.id,
      slug: doctors.slug,
      displayName: doctors.displayName,
      professionalTitle: doctors.professionalTitle,
      status: doctors.verificationStatus,
      note: doctors.verificationNote,
      isDemo: doctors.isDemo,
      createdAt: doctors.createdAt,
    })
    .from(doctors)
    .where(status ? eq(doctors.verificationStatus, status) : undefined)
    .orderBy(desc(doctors.createdAt), asc(doctors.displayName))
    .limit(limit);
  if (rows.length === 0) {
    return [];
  }
  const links = await database
    .select({ doctorId: doctorClinics.doctorId, clinicName: clinics.displayName })
    .from(doctorClinics)
    .innerJoin(clinics, eq(clinics.id, doctorClinics.clinicId))
    .where(
      inArray(
        doctorClinics.doctorId,
        rows.map((row) => row.id),
      ),
    );
  return rows.map((row) => ({
    ...row,
    clinicNames: links.filter((link) => link.doctorId === row.id).map((link) => link.clinicName),
  }));
}

type VerificationInput = {
  adminId: string;
  id: string;
  status: VerificationStatus;
  note: string;
};

async function setVerification(
  kind: "clinic" | "doctor",
  input: VerificationInput,
): Promise<VerificationResult> {
  const note = input.note.trim();
  if (input.status === "rejected" && note === "") {
    return { ok: false, reason: "note_required" };
  }

  return getDatabase().transaction(async (transaction) => {
    const table = kind === "clinic" ? clinics : doctors;
    const [current] = await transaction
      .select({ status: table.verificationStatus })
      .from(table)
      .where(eq(table.id, input.id))
      .for("update");
    if (!current) {
      return { ok: false, reason: "not_found" } as const;
    }
    if (current.status === input.status) {
      return { ok: false, reason: "unchanged" } as const;
    }
    await transaction
      .update(table)
      .set({
        verificationStatus: input.status,
        verificationNote: note === "" ? null : note,
        updatedAt: new Date(),
      })
      .where(and(eq(table.id, input.id)));
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: `${kind}.verification_changed`,
      resourceType: kind,
      resourceId: input.id,
      metadata: { from: current.status, to: input.status, note: note === "" ? null : note },
    });
    return { ok: true } as const;
  });
}

export function setClinicVerification(input: VerificationInput): Promise<VerificationResult> {
  return setVerification("clinic", input);
}

export function setDoctorVerification(input: VerificationInput): Promise<VerificationResult> {
  return setVerification("doctor", input);
}
