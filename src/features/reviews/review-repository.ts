import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { appointments, patientProfiles, reviews, user } from "@/server/db/schema";

export type ReviewFailure = "not_found" | "not_eligible" | "already_reviewed";

export type OwnReview = {
  rating: number;
  reviewText: string;
  status: "pending" | "approved" | "rejected";
};

export type PublicReview = {
  id: string;
  rating: number;
  reviewText: string;
  createdAt: Date;
  authorName: string;
};

export type RatingSummary = { average: number; count: number };

export function publicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
}

export async function createReview(input: {
  userId: string;
  appointmentId: string;
  rating: number;
  reviewText: string;
}): Promise<{ ok: true } | { ok: false; reason: ReviewFailure }> {
  try {
    return await getDatabase().transaction(async (transaction) => {
      const [appointment] = await transaction
        .select({
          id: appointments.id,
          status: appointments.status,
          doctorId: appointments.doctorId,
          patientId: appointments.patientId,
        })
        .from(appointments)
        .innerJoin(patientProfiles, eq(patientProfiles.id, appointments.patientId))
        .where(
          and(eq(appointments.id, input.appointmentId), eq(patientProfiles.userId, input.userId)),
        )
        .for("update", { of: appointments });
      if (!appointment) {
        return { ok: false, reason: "not_found" } as const;
      }
      if (appointment.status !== "completed") {
        return { ok: false, reason: "not_eligible" } as const;
      }
      await transaction.insert(reviews).values({
        appointmentId: appointment.id,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        rating: input.rating,
        reviewText: input.reviewText,
      });
      return { ok: true } as const;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "already_reviewed" };
    }
    throw error;
  }
}

export async function findOwnReview(
  userId: string,
  appointmentId: string,
): Promise<OwnReview | null> {
  const [row] = await getDatabase()
    .select({
      rating: reviews.rating,
      reviewText: reviews.reviewText,
      status: reviews.moderationStatus,
    })
    .from(reviews)
    .innerJoin(patientProfiles, eq(patientProfiles.id, reviews.patientId))
    .where(and(eq(reviews.appointmentId, appointmentId), eq(patientProfiles.userId, userId)));
  return row ?? null;
}

export async function listApprovedReviews(doctorId: string, limit = 20): Promise<PublicReview[]> {
  const rows = await getDatabase()
    .select({
      id: reviews.id,
      rating: reviews.rating,
      reviewText: reviews.reviewText,
      createdAt: reviews.createdAt,
      name: user.name,
    })
    .from(reviews)
    .innerJoin(patientProfiles, eq(patientProfiles.id, reviews.patientId))
    .innerJoin(user, eq(user.id, patientProfiles.userId))
    .where(and(eq(reviews.doctorId, doctorId), eq(reviews.moderationStatus, "approved")))
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    id: row.id,
    rating: row.rating,
    reviewText: row.reviewText,
    createdAt: row.createdAt,
    authorName: publicName(row.name),
  }));
}

export async function getRatingSummaries(doctorIds: string[]): Promise<Map<string, RatingSummary>> {
  if (doctorIds.length === 0) {
    return new Map();
  }
  const rows = await getDatabase()
    .select({
      doctorId: reviews.doctorId,
      average: sql<number>`avg(${reviews.rating})`.mapWith(Number),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(reviews)
    .where(and(inArray(reviews.doctorId, doctorIds), eq(reviews.moderationStatus, "approved")))
    .groupBy(reviews.doctorId);
  return new Map(
    rows.map((row) => [
      row.doctorId,
      { average: Math.round(row.average * 10) / 10, count: row.count },
    ]),
  );
}
