import type { Locale } from "@/i18n/routing";
import { getDoctorSummariesByIds } from "@/features/doctors/doctor-search-repository";
import type { DoctorSummary } from "@/features/doctors/types";
import type { ProfileValues } from "@/features/auth/schemas";
import {
  ensurePatientProfileId,
  findPublicDoctorId,
  listFavoriteDoctorIds,
  listFavoriteDoctorSlugs,
  toggleFavoriteRow,
  updatePatientProfile,
} from "./patient-repository";

export type FavoriteToggleResult = { status: "saved" | "removed" } | { status: "not_found" };

export async function toggleFavorite(
  userId: string,
  doctorSlug: string,
): Promise<FavoriteToggleResult> {
  const doctorId = await findPublicDoctorId(doctorSlug);
  if (!doctorId) {
    return { status: "not_found" };
  }
  const patientId = await ensurePatientProfileId(userId);
  const isSaved = await toggleFavoriteRow(patientId, doctorId);
  return { status: isSaved ? "saved" : "removed" };
}

export async function listFavoriteDoctors(
  userId: string,
  locale: Locale,
): Promise<DoctorSummary[]> {
  return getDoctorSummariesByIds(await listFavoriteDoctorIds(userId), locale);
}

export async function listFavoriteSlugs(userId: string): Promise<Set<string>> {
  return new Set(await listFavoriteDoctorSlugs(userId));
}

export async function saveProfile(userId: string, values: ProfileValues): Promise<boolean> {
  return updatePatientProfile(userId, {
    name: values.name,
    phone: values.phone === "" ? null : values.phone,
    preferredLanguage: values.preferredLanguage,
    country: values.country === "" ? null : values.country,
    preferredCitySlug: values.preferredCity === "" ? null : values.preferredCity,
  });
}
