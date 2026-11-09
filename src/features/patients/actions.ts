"use server";

import { revalidatePath } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { z } from "zod";
import { createProfileSchema } from "@/features/auth/schemas";
import { getCurrentUser, redirectToLogin } from "@/server/auth/session";
import { saveProfile, toggleFavorite } from "./patient-service";

const favoriteInputSchema = z.object({ doctorSlug: z.string().regex(/^[a-z0-9-]{1,80}$/) });

export type ProfileActionResult =
  { ok: true } | { ok: false; reason: "unauthorized" | "invalid" | "failed" };

export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale);
  }
  const input = favoriteInputSchema.safeParse({ doctorSlug: formData.get("doctorSlug") });
  if (input.success) {
    await toggleFavorite(user.id, input.data.doctorSlug);
    revalidatePath("/", "layout");
  }
}

export async function updateProfileAction(values: unknown): Promise<ProfileActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, reason: "unauthorized" };
  }
  const validation = await getTranslations("Validation");
  const parsed = createProfileSchema(validation).safeParse(values);
  if (!parsed.success) {
    return { ok: false, reason: "invalid" };
  }
  const saved = await saveProfile(user.id, parsed.data);
  if (!saved) {
    return { ok: false, reason: "failed" };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
