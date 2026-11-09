"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { findClinicAccess } from "@/features/clinic-admin/access";
import { formValues, parseForm } from "@/features/clinic-admin/schemas";
import { failure, success, type ActionState } from "@/lib/form-state";
import { getCurrentUser } from "@/server/auth/session";
import { setClinicInsurers } from "./insurance-repository";

const insurancePayload = z.object({
  insurerIds: z.array(z.uuid({ error: "selectionInvalid" })).max(100),
});

export async function saveClinicInsurersAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  const slug = formData.get("clinicSlug");
  if (!user || user.role !== "clinic_admin" || typeof slug !== "string") {
    return failure("forbidden");
  }
  const access = await findClinicAccess(user.id, slug);
  if (!access) {
    return failure("forbidden");
  }
  const parsed = parseForm(insurancePayload, formValues(formData, ["insurerIds"]));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await setClinicInsurers({
    clinicId: access.clinicId,
    actorId: user.id,
    insurerIds: parsed.data.insurerIds,
  });
  if (!result.ok) {
    return failure("selectionInvalid", { insurerIds: "selectionInvalid" });
  }
  revalidatePath("/", "layout");
  return success("insurersSaved");
}
