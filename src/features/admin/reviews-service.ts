import { asc, eq } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { recordAudit } from "@/server/audit/audit";
import { doctors, patientProfiles, reviews, user } from "@/server/db/schema";

export type ModerationStatus = "pending" | "approved" | "rejected";

export type ReviewRow = {
  id: string;
  rating: number;
  reviewText: string;
  status: ModerationStatus;
  createdAt: Date;
  doctorName: string;
  authorName: string;
};

export type ModerationResult = { ok: true } | { ok: false; reason: "not_found" | "unchanged" };

export async function listReviewsForModeration(
  status: ModerationStatus,
  limit = 100,
): Promise<ReviewRow[]> {
  return getDatabase()
    .select({
      id: reviews.id,
      rating: reviews.rating,
      reviewText: reviews.reviewText,
      status: reviews.moderationStatus,
      createdAt: reviews.createdAt,
      doctorName: doctors.displayName,
      authorName: user.name,
    })
    .from(reviews)
    .innerJoin(doctors, eq(doctors.id, reviews.doctorId))
    .innerJoin(patientProfiles, eq(patientProfiles.id, reviews.patientId))
    .innerJoin(user, eq(user.id, patientProfiles.userId))
    .where(eq(reviews.moderationStatus, status))
    .orderBy(asc(reviews.createdAt))
    .limit(limit);
}

export async function moderateReview(input: {
  adminId: string;
  reviewId: string;
  status: "approved" | "rejected";
}): Promise<ModerationResult> {
  return getDatabase().transaction(async (transaction) => {
    const [current] = await transaction
      .select({ status: reviews.moderationStatus })
      .from(reviews)
      .where(eq(reviews.id, input.reviewId))
      .for("update");
    if (!current) {
      return { ok: false, reason: "not_found" } as const;
    }
    if (current.status === input.status) {
      return { ok: false, reason: "unchanged" } as const;
    }
    await transaction
      .update(reviews)
      .set({ moderationStatus: input.status })
      .where(eq(reviews.id, input.reviewId));
    await recordAudit(transaction, {
      actorId: input.adminId,
      action: "review.moderated",
      resourceType: "review",
      resourceId: input.reviewId,
      metadata: { from: current.status, to: input.status },
    });
    return { ok: true } as const;
  });
}
