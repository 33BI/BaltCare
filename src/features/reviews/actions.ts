"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { formValues, parseForm } from "@/features/clinic-admin/schemas";
import { failure, success, type ActionState } from "@/lib/form-state";
import { getCurrentUser } from "@/server/auth/session";
import { createReview } from "./review-repository";

const reviewFormSchema = z.object({
  appointmentId: z.uuid({ error: "invalid" }),
  rating: z.coerce
    .number({ error: "ratingInvalid" })
    .int({ error: "ratingInvalid" })
    .min(1, { error: "ratingInvalid" })
    .max(5, { error: "ratingInvalid" }),
  reviewText: z.string().trim().max(1000, { error: "reviewLong" }),
});

export async function submitReviewAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "patient") {
    return failure("forbidden");
  }
  const parsed = parseForm(reviewFormSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await createReview({ userId: user.id, ...parsed.data });
  if (!result.ok) {
    const codes = {
      not_found: "notFound",
      not_eligible: "notEligible",
      already_reviewed: "alreadyReviewed",
    } as const;
    return failure(codes[result.reason]);
  }
  revalidatePath("/", "layout");
  return success("reviewSubmitted");
}
