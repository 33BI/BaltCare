import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getServiceAvailability } from "@/features/booking/availability-service";
import {
  createCity,
  createSpecialty,
  listAdminCities,
  listAdminSpecialties,
  updateCity,
  updateSpecialty,
} from "@/features/admin/catalog-service";
import { listAuditLog, getPlatformOverview } from "@/features/admin/audit-service";
import { listReviewsForModeration, moderateReview } from "@/features/admin/reviews-service";
import {
  addClinicAdministrator,
  listUsers,
  removeClinicAdministrator,
  setUserStatus,
} from "@/features/admin/users-service";
import {
  listClinicsForVerification,
  listDoctorsForVerification,
  setClinicVerification,
  setDoctorVerification,
} from "@/features/admin/verification-service";
import { findClinicAccess } from "@/features/clinic-admin/access";
import { getClinicProfile } from "@/features/clinics/clinic-repository";
import { getDoctorProfile } from "@/features/doctors/doctor-profile-repository";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { parseSearchCriteria } from "@/features/search/search-criteria";
import { listSpecialties } from "@/features/specialties/specialty-repository";
import { getDatabase, getPool } from "@/server/db/client";
import { auditLog, cities, reviews, session, specialties, user } from "@/server/db/schema";
import { seedProviders } from "@/server/db/seeds/seed-providers";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";
import {
  createBookableDoctor,
  createPatient,
  createPlatformAdmin,
  insertPastAppointment,
  removeFixtures,
} from "../support/fixtures";

async function cleanup(): Promise<void> {
  await removeFixtures();
  await getDatabase().delete(specialties).where(like(specialties.slug, "it-%"));
  await getDatabase().delete(cities).where(like(cities.slug, "it-%"));
}

beforeAll(async () => {
  await cleanup();
  await seedReferenceData(getDatabase());
  await seedProviders(getDatabase());
});

afterAll(async () => {
  await cleanup();
  await getPool().end();
});

describe("clinic verification", () => {
  it("lists pending clinics and records an approval with the reviewer and previous state", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createPlatformAdmin();

    const pending = await listClinicsForVerification("pending");
    expect(pending.map((clinic) => clinic.id)).toContain(doctor.clinicId);

    const result = await setClinicVerification({
      adminId: admin.userId,
      id: doctor.clinicId,
      status: "verified",
      note: "Licence checked",
    });
    const profile = await getClinicProfile(doctor.clinicSlug);
    const audit = await listAuditLog({ action: "clinic.verification_changed" }, 1);

    expect(result).toEqual({ ok: true });
    expect(profile?.isVerified).toBe(true);
    expect((await listClinicsForVerification("pending")).map((clinic) => clinic.id)).not.toContain(
      doctor.clinicId,
    );
    expect(audit.rows[0]).toMatchObject({
      resourceId: doctor.clinicId,
      actorEmail: expect.stringContaining("it-patient-"),
      metadata: { from: "pending", to: "verified", note: "Licence checked" },
    });
  });

  it("excludes a rejected clinic from search, profiles and booking", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createPlatformAdmin();
    const before = await searchDoctors(
      parseSearchCriteria({ q: doctor.slug.replace("it-doctor-", "") }),
      "en",
      10,
    );
    expect(before.total).toBe(1);

    expect(
      await setClinicVerification({
        adminId: admin.userId,
        id: doctor.clinicId,
        status: "rejected",
        note: "",
      }),
    ).toEqual({ ok: false, reason: "note_required" });
    expect(
      await setClinicVerification({
        adminId: admin.userId,
        id: doctor.clinicId,
        status: "rejected",
        note: "Could not verify registration",
      }),
    ).toEqual({ ok: true });

    expect(await getClinicProfile(doctor.clinicSlug)).toBeNull();
    expect(
      (
        await searchDoctors(
          parseSearchCriteria({ q: doctor.slug.replace("it-doctor-", "") }),
          "en",
          10,
        )
      ).total,
    ).toBe(0);
    expect(await getServiceAvailability(doctor.serviceId)).toBeNull();

    await setClinicVerification({
      adminId: admin.userId,
      id: doctor.clinicId,
      status: "pending",
      note: "",
    });
    expect(
      (
        await searchDoctors(
          parseSearchCriteria({ q: doctor.slug.replace("it-doctor-", "") }),
          "en",
          10,
        )
      ).total,
    ).toBe(1);
  });

  it("rejects no-op changes and unknown clinics", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createPlatformAdmin();

    expect(
      await setClinicVerification({
        adminId: admin.userId,
        id: doctor.clinicId,
        status: "pending",
        note: "",
      }),
    ).toEqual({ ok: false, reason: "unchanged" });
    expect(
      await setClinicVerification({
        adminId: admin.userId,
        id: randomUUID(),
        status: "verified",
        note: "",
      }),
    ).toEqual({ ok: false, reason: "not_found" });
  });
});

describe("doctor verification", () => {
  it("labels, verifies and rejects a doctor in public results", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createPlatformAdmin();
    const verifiedOnly = parseSearchCriteria({
      q: doctor.slug.replace("it-doctor-", ""),
      verified: "1",
    });

    expect((await listDoctorsForVerification("pending")).map((row) => row.id)).toContain(
      doctor.doctorId,
    );
    expect((await getDoctorProfile(doctor.slug, "en"))?.isVerified).toBe(false);
    expect((await searchDoctors(verifiedOnly, "en", 10)).total).toBe(0);

    expect(
      await setDoctorVerification({
        adminId: admin.userId,
        id: doctor.doctorId,
        status: "verified",
        note: "",
      }),
    ).toEqual({ ok: true });
    expect((await getDoctorProfile(doctor.slug, "en"))?.isVerified).toBe(true);
    expect((await searchDoctors(verifiedOnly, "en", 10)).total).toBe(1);

    expect(
      await setDoctorVerification({
        adminId: admin.userId,
        id: doctor.doctorId,
        status: "rejected",
        note: "Credentials not confirmed",
      }),
    ).toEqual({ ok: true });
    expect(await getDoctorProfile(doctor.slug, "en")).toBeNull();
    expect(
      (
        await searchDoctors(
          parseSearchCriteria({ q: doctor.slug.replace("it-doctor-", "") }),
          "en",
          10,
        )
      ).total,
    ).toBe(0);
    expect(await getServiceAvailability(doctor.serviceId)).toBeNull();
  });
});

describe("user management", () => {
  it("suspends a user, ends their sessions and records the change", async () => {
    const admin = await createPlatformAdmin();
    const patient = await createPatient();
    await getDatabase()
      .insert(session)
      .values({
        id: randomUUID(),
        token: randomUUID(),
        userId: patient.userId,
        expiresAt: new Date(Date.now() + 3_600_000),
      });

    expect(
      await setUserStatus({ adminId: admin.userId, userId: patient.userId, status: "suspended" }),
    ).toEqual({
      ok: true,
    });
    const [row] = await getDatabase().select().from(user).where(eq(user.id, patient.userId));
    const sessions = await getDatabase()
      .select()
      .from(session)
      .where(eq(session.userId, patient.userId));

    expect(row?.status).toBe("suspended");
    expect(sessions).toHaveLength(0);
    expect(
      await setUserStatus({ adminId: admin.userId, userId: patient.userId, status: "suspended" }),
    ).toEqual({
      ok: false,
      reason: "unchanged",
    });
    expect(
      await setUserStatus({ adminId: admin.userId, userId: patient.userId, status: "active" }),
    ).toEqual({
      ok: true,
    });
    const history = await listAuditLog({ action: "user.status_changed" }, 1);
    expect(history.rows[0]?.metadata).toMatchObject({ from: "suspended", to: "active" });
  });

  it("protects administrators and the acting admin", async () => {
    const admin = await createPlatformAdmin();
    const other = await createPlatformAdmin();

    expect(
      await setUserStatus({ adminId: admin.userId, userId: admin.userId, status: "suspended" }),
    ).toEqual({
      ok: false,
      reason: "self_action",
    });
    expect(
      await setUserStatus({ adminId: admin.userId, userId: other.userId, status: "suspended" }),
    ).toEqual({
      ok: false,
      reason: "admin_protected",
    });
    expect(
      await setUserStatus({ adminId: admin.userId, userId: "missing", status: "suspended" }),
    ).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("adds and removes clinic administrators and keeps the role consistent", async () => {
    const admin = await createPlatformAdmin();
    const doctor = await createBookableDoctor();
    const other = await createBookableDoctor();
    const patient = await createPatient();
    const input = { adminId: admin.userId, userId: patient.userId };

    expect(await addClinicAdministrator({ ...input, clinicId: doctor.clinicId })).toEqual({
      ok: true,
    });
    expect(await addClinicAdministrator({ ...input, clinicId: doctor.clinicId })).toEqual({
      ok: false,
      reason: "already_member",
    });
    expect(await addClinicAdministrator({ ...input, clinicId: randomUUID() })).toEqual({
      ok: false,
      reason: "clinic_not_found",
    });
    expect(await findClinicAccess(patient.userId, doctor.clinicSlug)).not.toBeNull();
    expect(await findClinicAccess(patient.userId, other.clinicSlug)).toBeNull();
    const [promoted] = await getDatabase().select().from(user).where(eq(user.id, patient.userId));
    expect(promoted?.role).toBe("clinic_admin");

    await addClinicAdministrator({ ...input, clinicId: other.clinicId });
    expect(await removeClinicAdministrator({ ...input, clinicId: doctor.clinicId })).toEqual({
      ok: true,
    });
    const [still] = await getDatabase().select().from(user).where(eq(user.id, patient.userId));
    expect(still?.role).toBe("clinic_admin");

    expect(await removeClinicAdministrator({ ...input, clinicId: other.clinicId })).toEqual({
      ok: true,
    });
    const [demoted] = await getDatabase().select().from(user).where(eq(user.id, patient.userId));
    expect(demoted?.role).toBe("patient");
    expect(await removeClinicAdministrator({ ...input, clinicId: other.clinicId })).toEqual({
      ok: false,
      reason: "not_member",
    });
  });

  it("never lowers a platform administrator's role when memberships change", async () => {
    const admin = await createPlatformAdmin();
    const target = await createPlatformAdmin();
    const doctor = await createBookableDoctor();

    await addClinicAdministrator({
      adminId: admin.userId,
      userId: target.userId,
      clinicId: doctor.clinicId,
    });
    await removeClinicAdministrator({
      adminId: admin.userId,
      userId: target.userId,
      clinicId: doctor.clinicId,
    });
    const [row] = await getDatabase().select().from(user).where(eq(user.id, target.userId));
    expect(row?.role).toBe("platform_admin");
  });

  it("searches users and escapes wildcards", async () => {
    const patient = await createPatient();
    const found = await listUsers(patient.userId.slice(0, 20), 1);
    expect(found.users.map((row) => row.id)).toContain(patient.userId);
    expect((await listUsers("%", 1)).total).toBe(0);
    expect((await listUsers(undefined, 1)).users.length).toBeLessThanOrEqual(20);
  });
});

describe("catalog management", () => {
  it("creates, updates and audits specialties visible to the public in every language", async () => {
    const admin = await createPlatformAdmin();
    const slug = `it-${randomUUID().slice(0, 8)}`;
    const names = { en: "Allergist", lv: "Alergologs", lt: "Alergologas", et: "Allergoloog" };

    expect(await createSpecialty({ adminId: admin.userId, slug, names, sortOrder: 99 })).toEqual({
      ok: true,
    });
    expect(await createSpecialty({ adminId: admin.userId, slug, names, sortOrder: 99 })).toEqual({
      ok: false,
      reason: "slug_taken",
    });
    expect((await listSpecialties("lv")).find((row) => row.slug === slug)?.name).toBe("Alergologs");
    expect((await listSpecialties("et")).find((row) => row.slug === slug)?.name).toBe(
      "Allergoloog",
    );

    const created = (await listAdminSpecialties()).find((row) => row.slug === slug);
    expect(
      await updateSpecialty({
        adminId: admin.userId,
        id: created?.id ?? "",
        names: { ...names, en: "Allergy specialist" },
        sortOrder: 98,
      }),
    ).toEqual({ ok: true });
    expect((await listSpecialties("en")).find((row) => row.slug === slug)?.name).toBe(
      "Allergy specialist",
    );
    expect(
      await updateSpecialty({ adminId: admin.userId, id: randomUUID(), names, sortOrder: 1 }),
    ).toEqual({ ok: false, reason: "not_found" });
    expect((await listAuditLog({ resourceType: "specialty" }, 1)).total).toBeGreaterThanOrEqual(2);
  });

  it("creates and edits cities with unique slugs", async () => {
    const admin = await createPlatformAdmin();
    const slug = `it-${randomUUID().slice(0, 8)}`;
    const input = {
      adminId: admin.userId,
      countryCode: "LV" as const,
      slug,
      name: "Testpils",
      latitude: 57,
      longitude: 25,
    };

    expect(await createCity(input)).toEqual({ ok: true });
    expect(await createCity(input)).toEqual({ ok: false, reason: "slug_taken" });
    const city = (await listAdminCities()).find((row) => row.slug === slug);
    expect(city).toMatchObject({ name: "Testpils", countryCode: "LV" });
    expect(
      await updateCity({
        adminId: admin.userId,
        id: city?.id ?? "",
        name: "Testpils Nova",
        latitude: 57.1,
        longitude: 25.1,
      }),
    ).toEqual({ ok: true });
    expect((await listAdminCities()).find((row) => row.slug === slug)).toMatchObject({
      name: "Testpils Nova",
      latitude: 57.1,
    });
  });
});

describe("review moderation", () => {
  it("moderates pending reviews once and records the decision", async () => {
    const admin = await createPlatformAdmin();
    const doctor = await createBookableDoctor();
    const appointmentId = await insertPastAppointment(doctor);
    const [appointment] = await getDatabase().query.appointments.findMany({
      where: (table, { eq: equals }) => equals(table.id, appointmentId),
    });
    const [review] = await getDatabase()
      .insert(reviews)
      .values({
        appointmentId,
        patientId: appointment?.patientId ?? "",
        doctorId: doctor.doctorId,
        rating: 5,
        reviewText: "Fictional review for a test",
      })
      .returning();

    expect((await listReviewsForModeration("pending")).map((row) => row.id)).toContain(review?.id);
    expect(
      await moderateReview({
        adminId: admin.userId,
        reviewId: review?.id ?? "",
        status: "approved",
      }),
    ).toEqual({
      ok: true,
    });
    expect(
      await moderateReview({
        adminId: admin.userId,
        reviewId: review?.id ?? "",
        status: "approved",
      }),
    ).toEqual({
      ok: false,
      reason: "unchanged",
    });
    expect(
      await moderateReview({ adminId: admin.userId, reviewId: randomUUID(), status: "rejected" }),
    ).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect((await listReviewsForModeration("approved")).map((row) => row.id)).toContain(review?.id);
  });

  it("rejects ratings outside one to five at the database", async () => {
    const doctor = await createBookableDoctor();
    const appointmentId = await insertPastAppointment(doctor);
    const [appointment] = await getDatabase().query.appointments.findMany({
      where: (table, { eq: equals }) => equals(table.id, appointmentId),
    });
    await expect(
      getDatabase()
        .insert(reviews)
        .values({
          appointmentId,
          patientId: appointment?.patientId ?? "",
          doctorId: doctor.doctorId,
          rating: 6,
        }),
    ).rejects.toThrow();
  });
});

describe("audit log and overview", () => {
  it("filters and paginates the audit log and keeps entries when the actor is deleted", async () => {
    const admin = await createPlatformAdmin();
    const doctor = await createBookableDoctor();
    await setClinicVerification({
      adminId: admin.userId,
      id: doctor.clinicId,
      status: "verified",
      note: "ok",
    });

    const filtered = await listAuditLog(
      { action: "clinic.verification_changed", resourceType: "clinic" },
      1,
    );
    expect(filtered.rows.every((row) => row.action === "clinic.verification_changed")).toBe(true);
    expect(filtered.rows.length).toBeLessThanOrEqual(25);
    const second = await listAuditLog({}, 2);
    expect(second.rows.length).toBeLessThanOrEqual(25);

    const before = filtered.total;
    await getDatabase().delete(user).where(eq(user.id, admin.userId));
    const after = await listAuditLog({ action: "clinic.verification_changed" }, 1);
    expect(after.total).toBe(before);
    expect(after.rows.some((row) => row.actorName === null)).toBe(true);
    expect(await getDatabase().select().from(auditLog).limit(1)).toHaveLength(1);
  });

  it("summarizes the platform", async () => {
    const overview = await getPlatformOverview(new Date());
    expect(overview.pendingClinics).toBeGreaterThanOrEqual(9);
    expect(overview.pendingDoctors).toBeGreaterThanOrEqual(18);
    expect(overview.users).toBeGreaterThanOrEqual(0);
  });
});
