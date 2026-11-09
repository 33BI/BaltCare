"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { failure, success, type ActionState } from "@/lib/form-state";
import { getCurrentUser } from "@/server/auth/session";
import { markAllRead, savePreferences } from "./notification-repository";

const preferencesSchema = z.object({
  emailBookingUpdates: z.boolean(),
  emailReminders: z.boolean(),
});

export async function savePreferencesAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return failure("forbidden");
  }
  const parsed = preferencesSchema.safeParse({
    emailBookingUpdates: formData.get("emailBookingUpdates") === "on",
    emailReminders: formData.get("emailReminders") === "on",
  });
  if (!parsed.success) {
    return failure("invalid");
  }
  await savePreferences(user.id, parsed.data);
  revalidatePath("/", "layout");
  return success("preferencesSaved");
}

export async function markNotificationsReadAction(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return failure("forbidden");
  }
  await markAllRead(user.id);
  revalidatePath("/", "layout");
  return success("notificationsRead");
}
