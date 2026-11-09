import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { moderateReview } from "@/features/admin/reviews-service";
import { getServiceAvailability } from "@/features/booking/availability-service";
import { getClinicProfile } from "@/features/clinics/clinic-repository";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { setClinicInsurers } from "@/features/insurance/insurance-repository";
import {
  notifyBookingConfirmed,
  notifyAppointmentCancelled,
  sendDueReminders,
} from "@/features/notifications/appointment-notifications";
import {
  countFailedSince,
  countUnread,
  insertNotification,
  listInAppNotifications,
  markAllRead,
  markFailed,
  savePreferences,
} from "@/features/notifications/notification-repository";
import { notifyUser } from "@/features/notifications/notification-service";
import {
  createReview,
  findOwnReview,
  getRatingSummaries,
  listApprovedReviews,
} from "@/features/reviews/review-repository";
import { parseSearchCriteria, type RawSearchParams } from "@/features/search/search-criteria";
import { getDatabase, getPool } from "@/server/db/client";
import { auditLog, notifications, reviews, user } from "@/server/db/schema";
import {
  createBookableDoctor,
  createInsurerFixture,
  createPlatformAdmin,
  insertAppointmentAt,
  removeFixtures,
} from "../support/fixtures";
import { waitForEmail } from "../support/mailpit";

function search(raw: RawSearchParams) {
  return searchDoctors(parseSearchCriteria(raw), "en", 100);
}

async function rowsFor(userId: string) {
  return getDatabase().select().from(notifications).where(eq(notifications.userId, userId));
}

async function emailOf(userId: string): Promise<string> {
  const [row] = await getDatabase().select().from(user).where(eq(user.id, userId));
  return row?.email ?? "";
}

beforeAll(removeFixtures);
afterAll(async () => {
  await removeFixtures();
  await getPool().end();
});

describe("notifications", () => {
  it("creates an in-app item, sends a privacy-safe email and marks it delivered", async () => {
    const doctor = await createBookableDoctor();
    const { appointmentId, userId } = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );

    await notifyBookingConfirmed(appointmentId);

    const rows = await rowsFor(userId);
    const inApp = rows.find((row) => row.channel === "in_app");
    const email = rows.find((row) => row.channel === "email");
    expect(inApp?.type).toBe("booking_confirmed");
    expect(email?.status).toBe("sent");
    expect(email?.sentAt).not.toBeNull();

    const message = await waitForEmail(await emailOf(userId));
    expect(message.Subject).toBe("Your appointment is confirmed");
    expect(message.Text).toContain("Dr. Integration");
  });

  it("does not repeat a notification with the same dedupe key", async () => {
    const doctor = await createBookableDoctor();
    const { appointmentId, userId } = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );
    const input = {
      userId,
      type: "appointment_reminder" as const,
      payload: { appointmentId },
      path: `/account/appointments/${appointmentId}`,
      dedupeKey: `appointment_reminder:${appointmentId}`,
    };

    await notifyUser(input);
    await notifyUser(input);

    const rows = await rowsFor(userId);
    expect(rows.filter((row) => row.channel === "in_app")).toHaveLength(1);
    expect(rows.filter((row) => row.channel === "email")).toHaveLength(1);
  });

  it("respects email preferences while still keeping the in-app item", async () => {
    const doctor = await createBookableDoctor();
    const { appointmentId, userId } = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );
    await savePreferences(userId, { emailBookingUpdates: false, emailReminders: true });

    await notifyBookingConfirmed(appointmentId);

    const rows = await rowsFor(userId);
    expect(rows.filter((row) => row.channel === "in_app")).toHaveLength(1);
    expect(rows.filter((row) => row.channel === "email")).toHaveLength(0);
  });

  it("sends clinic cancellations to the patient only for clinic-initiated cancels", async () => {
    const doctor = await createBookableDoctor();
    const { appointmentId, userId } = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );

    await notifyAppointmentCancelled(appointmentId, "patient");
    expect(
      (await rowsFor(userId)).filter((row) => row.type === "appointment_cancelled_by_clinic"),
    ).toHaveLength(0);

    await notifyAppointmentCancelled(appointmentId, "clinic");
    expect(
      (await rowsFor(userId)).filter((row) => row.type === "appointment_cancelled_by_clinic")
        .length,
    ).toBeGreaterThan(0);
  });

  it("sends reminders once, only for confirmed appointments inside the window", async () => {
    const doctor = await createBookableDoctor();
    const inside = new Date(Date.now() + 24 * 3_600_000);
    const confirmed = await insertAppointmentAt(doctor, inside, "confirmed");
    const secondDoctor = await createBookableDoctor();
    const pending = await insertAppointmentAt(secondDoctor, inside, "pending");
    const thirdDoctor = await createBookableDoctor();
    const outside = await insertAppointmentAt(
      thirdDoctor,
      new Date(Date.now() + 60 * 3_600_000),
      "confirmed",
    );

    const first = await sendDueReminders(new Date());
    expect(first.sent).toBeGreaterThanOrEqual(1);
    const afterFirst = await rowsFor(confirmed.userId);
    expect(afterFirst.filter((row) => row.type === "appointment_reminder")).toHaveLength(2);

    await sendDueReminders(new Date());
    const afterSecond = await rowsFor(confirmed.userId);
    expect(afterSecond.filter((row) => row.type === "appointment_reminder")).toHaveLength(2);

    expect(await rowsFor(pending.userId)).toHaveLength(0);
    expect(await rowsFor(outside.userId)).toHaveLength(0);
  });

  it("tracks unread items and failed deliveries", async () => {
    const doctor = await createBookableDoctor();
    const { appointmentId, userId } = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "confirmed",
    );
    await notifyBookingConfirmed(appointmentId);
    expect(await countUnread(userId)).toBe(1);
    expect(await listInAppNotifications(userId)).toHaveLength(1);
    await markAllRead(userId);
    expect(await countUnread(userId)).toBe(0);

    const before = await countFailedSince(new Date(Date.now() - 60_000));
    const id = await insertNotification({
      userId,
      type: "appointment_reminder",
      channel: "email",
      status: "pending",
      payload: {},
      dedupeKey: `failure-test:${appointmentId}`,
    });
    expect(id).not.toBeNull();
    await markFailed(id ?? "", "SmtpError ECONNREFUSED");
    expect(await countFailedSince(new Date(Date.now() - 60_000))).toBe(before + 1);
  });
});

describe("reviews", () => {
  it("only lets the patient of a completed appointment review it, once", async () => {
    const doctor = await createBookableDoctor();
    const pending = await insertAppointmentAt(
      doctor,
      new Date(Date.now() + 72 * 3_600_000),
      "pending",
    );
    const completed = await insertAppointmentAt(
      doctor,
      new Date(Date.now() - 4 * 3_600_000),
      "completed",
    );
    const stranger = await insertAppointmentAt(
      await createBookableDoctor(),
      new Date(Date.now() - 4 * 3_600_000),
      "completed",
    );

    expect(
      await createReview({
        userId: pending.userId,
        appointmentId: pending.appointmentId,
        rating: 5,
        reviewText: "",
      }),
    ).toEqual({ ok: false, reason: "not_eligible" });
    expect(
      await createReview({
        userId: stranger.userId,
        appointmentId: completed.appointmentId,
        rating: 5,
        reviewText: "",
      }),
    ).toEqual({ ok: false, reason: "not_found" });
    expect(
      await createReview({
        userId: completed.userId,
        appointmentId: completed.appointmentId,
        rating: 4,
        reviewText: "Friendly reception",
      }),
    ).toEqual({ ok: true });
    expect(
      await createReview({
        userId: completed.userId,
        appointmentId: completed.appointmentId,
        rating: 1,
        reviewText: "",
      }),
    ).toEqual({ ok: false, reason: "already_reviewed" });

    expect((await findOwnReview(completed.userId, completed.appointmentId))?.status).toBe(
      "pending",
    );
  });

  it("publishes a review and its rating only after moderation, with an abbreviated name", async () => {
    const doctor = await createBookableDoctor();
    const first = await insertAppointmentAt(
      doctor,
      new Date(Date.now() - 4 * 3_600_000),
      "completed",
    );
    const second = await insertAppointmentAt(
      doctor,
      new Date(Date.now() - 8 * 3_600_000),
      "completed",
    );
    await createReview({
      userId: first.userId,
      appointmentId: first.appointmentId,
      rating: 5,
      reviewText: "Great",
    });
    await createReview({
      userId: second.userId,
      appointmentId: second.appointmentId,
      rating: 4,
      reviewText: "Good",
    });

    expect(await listApprovedReviews(doctor.doctorId)).toHaveLength(0);
    expect((await getRatingSummaries([doctor.doctorId])).size).toBe(0);

    const admin = await createPlatformAdmin();
    const pendingRows = await getDatabase()
      .select()
      .from(reviews)
      .where(eq(reviews.doctorId, doctor.doctorId));
    for (const row of pendingRows) {
      await moderateReview({ adminId: admin.userId, reviewId: row.id, status: "approved" });
    }

    const approved = await listApprovedReviews(doctor.doctorId);
    expect(approved).toHaveLength(2);
    expect(approved.every((review) => review.authorName === "Integration P.")).toBe(true);
    expect((await getRatingSummaries([doctor.doctorId])).get(doctor.doctorId)).toEqual({
      average: 4.5,
      count: 2,
    });

    const summary = (await search({ q: "Integration" })).items.find(
      (item) => item.slug === doctor.slug,
    );
    expect(summary?.rating).toEqual({ average: 4.5, count: 2 });
  });
});

describe("insurance", () => {
  it("records declarations in the audit log and rejects unknown insurers", async () => {
    const doctor = await createBookableDoctor();
    const insurer = await createInsurerFixture();
    const admin = await createPlatformAdmin();

    expect(
      await setClinicInsurers({
        clinicId: doctor.clinicId,
        actorId: admin.userId,
        insurerIds: [insurer.id],
      }),
    ).toEqual({ ok: true });
    expect(
      await setClinicInsurers({
        clinicId: doctor.clinicId,
        actorId: admin.userId,
        insurerIds: ["00000000-0000-4000-8000-000000000000"],
      }),
    ).toEqual({ ok: false, reason: "invalid_insurer" });

    const entries = await getDatabase()
      .select()
      .from(auditLog)
      .where(
        and(
          eq(auditLog.action, "clinic.insurers_declared"),
          eq(auditLog.resourceId, doctor.clinicId),
        ),
      );
    expect(entries).toHaveLength(1);

    const clinic = await getClinicProfile(doctor.clinicSlug);
    expect(clinic?.insurers).toEqual([`Integration insurer ${insurer.slug}`]);
  });

  it("filters doctors by the insurer their clinic declares", async () => {
    const declaring = await createBookableDoctor();
    const other = await createBookableDoctor();
    const insurer = await createInsurerFixture();
    const admin = await createPlatformAdmin();
    await setClinicInsurers({
      clinicId: declaring.clinicId,
      actorId: admin.userId,
      insurerIds: [insurer.id],
    });

    const result = await search({ insurer: insurer.slug });
    expect(result.items.map((item) => item.slug)).toEqual([declaring.slug]);
    expect((await search({ insurer: "no-such-insurer" })).total).toBe(0);
    expect(other.slug).not.toBe(declaring.slug);
  });

  it("filters the demo catalogue by seeded insurers", async () => {
    const coast = await search({ insurer: "demo-insurer-coast" });
    expect(coast.total).toBeGreaterThan(0);
    expect(coast.items.every((item) => item.clinic?.slug === "demo-clinic-tallinn")).toBe(true);
  });
});

describe("availability search", () => {
  it("finds doctors that have a slot on a date and orders by earliest availability", async () => {
    const doctor = await createBookableDoctor();
    const availability = await getServiceAvailability(doctor.serviceId);
    const day = availability?.days.find((entry) => entry.slots.length > 0);
    expect(day).toBeDefined();

    const onDate = await search({ date: day?.date ?? "", specialty: "primary-care", city: "riga" });
    expect(onDate.items.map((item) => item.slug)).toContain(doctor.slug);

    const farAway = new Date(Date.now() + 400 * 24 * 3_600_000).toISOString().slice(0, 10);
    const outside = await search({ date: farAway, specialty: "primary-care", city: "riga" });
    expect(outside.items.map((item) => item.slug)).not.toContain(doctor.slug);

    const sorted = await search({ sort: "availability", specialty: "primary-care", city: "riga" });
    const times = sorted.items.map((item) => item.nextAvailable?.startsAt.getTime() ?? Infinity);
    expect(times).toEqual([...times].sort((left, right) => left - right));
  });
});
