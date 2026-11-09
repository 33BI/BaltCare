import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getServiceAvailability } from "@/features/booking/availability-service";
import { bookAppointment, getAppointment } from "@/features/booking/booking-service";
import { localMinuteOfDay } from "@/features/booking/time-zone";
import { findClinicAccess, listClinicMemberships } from "@/features/clinic-admin/access";
import { listClinicAppointments } from "@/features/clinic-admin/appointments-repository";
import { changeAppointmentStatus } from "@/features/clinic-admin/appointments-service";
import {
  getClinicProfileDetails,
  getClinicOverview,
  updateClinicProfile,
} from "@/features/clinic-admin/clinic-profile-repository";
import {
  createClinicDoctor,
  getClinicDoctor,
  listClinicDoctors,
  updateClinicDoctor,
} from "@/features/clinic-admin/doctors-repository";
import {
  addScheduleException,
  addScheduleRule,
  deleteScheduleException,
  deleteScheduleRule,
  listDoctorSchedule,
} from "@/features/clinic-admin/schedule-repository";
import {
  createClinicService,
  listClinicServices,
  updateClinicService,
} from "@/features/clinic-admin/services-repository";
import { getDatabase, getPool } from "@/server/db/client";
import {
  appointmentStatusHistory,
  appointments,
  availabilityRules,
  doctorClinics,
  doctors,
  specialties,
} from "@/server/db/schema";
import { seedProviders } from "@/server/db/seeds/seed-providers";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";
import {
  createBookableDoctor,
  createClinicAdmin,
  createPatient,
  removeFixtures,
  type BookableDoctor,
} from "../support/fixtures";

const hour = 3_600_000;
const timeZone = "Europe/Riga";

async function specialtyId(slug: string): Promise<string> {
  const [row] = await getDatabase().select().from(specialties).where(eq(specialties.slug, slug));
  if (!row) {
    throw new Error("Specialty missing");
  }
  return row.id;
}

async function slotsOf(doctor: BookableDoctor) {
  const availability = await getServiceAvailability(doctor.serviceId);
  return availability?.days.flatMap((day) => day.slots) ?? [];
}

async function farSlot(doctor: BookableDoctor): Promise<Date> {
  const threshold = Date.now() + 30 * hour;
  const slot = (await slotsOf(doctor)).find(
    (candidate) => candidate.startsAt.getTime() >= threshold,
  );
  if (!slot) {
    throw new Error("No slot available");
  }
  return slot.startsAt;
}

async function bookFor(doctor: BookableDoctor, startsAt: Date) {
  const patient = await createPatient();
  const result = await bookAppointment({
    userId: patient.userId,
    serviceId: doctor.serviceId,
    startsAt,
    idempotencyKey: randomUUID(),
  });
  if (!result.ok) {
    throw new Error("Booking failed");
  }
  return { patient, appointmentId: result.value.appointmentId };
}

async function insertPastAppointment(doctor: BookableDoctor, patientId: string) {
  const startsAt = new Date(Date.now() - 3 * hour);
  const [row] = await getDatabase()
    .insert(appointments)
    .values({
      patientId,
      doctorId: doctor.doctorId,
      clinicId: doctor.clinicId,
      serviceId: doctor.serviceId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60_000),
      consultationType: "in_person",
      priceCents: 4000,
      idempotencyKey: randomUUID(),
    })
    .returning();
  return row?.id ?? "";
}

beforeAll(async () => {
  await removeFixtures();
  await seedReferenceData(getDatabase());
  await seedProviders(getDatabase());
});

afterAll(async () => {
  await removeFixtures();
  await getPool().end();
});

describe("membership and access", () => {
  it("resolves a clinic only for its own members", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const adminA = await createClinicAdmin(clinicA.clinicId);
    const adminB = await createClinicAdmin(clinicB.clinicId);
    const patient = await createPatient();

    expect(await findClinicAccess(adminA.userId, clinicA.clinicSlug)).toMatchObject({
      clinicId: clinicA.clinicId,
      timeZone,
    });
    expect(await findClinicAccess(adminA.userId, clinicB.clinicSlug)).toBeNull();
    expect(await findClinicAccess(adminB.userId, clinicA.clinicSlug)).toBeNull();
    expect(await findClinicAccess(patient.userId, clinicA.clinicSlug)).toBeNull();
    expect((await listClinicMemberships(adminA.userId)).map((clinic) => clinic.slug)).toEqual([
      clinicA.clinicSlug,
    ]);
    expect(await listClinicMemberships(patient.userId)).toEqual([]);
  });
});

describe("appointment management", () => {
  it("shows a clinic only its own appointments, with the patient name", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const slot = await farSlot(clinicA);
    await bookFor(clinicA, slot);
    await bookFor(clinicB, await farSlot(clinicB));

    const forA = await listClinicAppointments(clinicA.clinicId, {});
    const forB = await listClinicAppointments(clinicB.clinicId, {});

    expect(forA).toHaveLength(1);
    expect(forA[0]).toMatchObject({ patientName: "Integration Patient", status: "confirmed" });
    expect(forB).toHaveLength(1);
    expect(forA[0]?.id).not.toBe(forB[0]?.id);
  });

  it("refuses status changes from another clinic and leaves the appointment untouched", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const adminB = await createClinicAdmin(clinicB.clinicId);
    const { patient, appointmentId } = await bookFor(clinicA, await farSlot(clinicA));

    const result = await changeAppointmentStatus({
      clinicId: clinicB.clinicId,
      appointmentId,
      status: "cancelled",
      userId: adminB.userId,
    });

    expect(result).toEqual({ ok: false, reason: "not_found" });
    expect((await getAppointment(patient.userId, appointmentId))?.status).toBe("confirmed");
  });

  it("lets the clinic cancel at any time, frees the slot and records who did it", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createClinicAdmin(doctor.clinicId);
    const slot = await farSlot(doctor);
    const { patient, appointmentId } = await bookFor(doctor, slot);

    const result = await changeAppointmentStatus({
      clinicId: doctor.clinicId,
      appointmentId,
      status: "cancelled",
      userId: admin.userId,
    });
    const history = await getDatabase()
      .select()
      .from(appointmentStatusHistory)
      .where(eq(appointmentStatusHistory.appointmentId, appointmentId));

    expect(result).toEqual({ ok: true });
    expect((await getAppointment(patient.userId, appointmentId))?.status).toBe("cancelled");
    expect(history.at(-1)).toMatchObject({
      previousStatus: "confirmed",
      newStatus: "cancelled",
      note: "cancelled_by_clinic",
      changedBy: admin.userId,
    });
    expect((await slotsOf(doctor)).map((candidate) => candidate.startsAt.getTime())).toContain(
      slot.getTime(),
    );
  });

  it("records outcomes only after the appointment has started", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createClinicAdmin(doctor.clinicId);
    const patient = await createPatient();
    const future = await bookFor(doctor, await farSlot(doctor));
    const pastId = await insertPastAppointment(doctor, patient.patientId);

    expect(
      await changeAppointmentStatus({
        clinicId: doctor.clinicId,
        appointmentId: future.appointmentId,
        status: "completed",
        userId: admin.userId,
      }),
    ).toEqual({ ok: false, reason: "too_early" });
    expect(
      await changeAppointmentStatus({
        clinicId: doctor.clinicId,
        appointmentId: pastId,
        status: "no_show",
        userId: admin.userId,
      }),
    ).toEqual({ ok: true });
  });

  it("rejects transitions out of final states", async () => {
    const doctor = await createBookableDoctor();
    const admin = await createClinicAdmin(doctor.clinicId);
    const patient = await createPatient();
    const pastId = await insertPastAppointment(doctor, patient.patientId);
    const base = { clinicId: doctor.clinicId, appointmentId: pastId, userId: admin.userId };

    expect(await changeAppointmentStatus({ ...base, status: "completed" })).toEqual({ ok: true });
    expect(await changeAppointmentStatus({ ...base, status: "cancelled" })).toEqual({
      ok: false,
      reason: "invalid_transition",
    });
    expect(await changeAppointmentStatus({ ...base, status: "confirmed" })).toEqual({
      ok: false,
      reason: "invalid_transition",
    });
  });

  it("filters upcoming and past appointments", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    await bookFor(doctor, await farSlot(doctor));
    await insertPastAppointment(doctor, patient.patientId);
    const now = new Date();

    expect(await listClinicAppointments(doctor.clinicId, { upcomingFrom: now })).toHaveLength(1);
    expect(await listClinicAppointments(doctor.clinicId, { pastBefore: now })).toHaveLength(1);
  });
});

describe("doctor management", () => {
  it("creates an unverified doctor linked only to the creating clinic", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const result = await createClinicDoctor(
      clinicA.clinicId,
      {
        displayName: "Dr. Šķirņu Tests",
        professionalTitle: "Dermatologist",
        yearsOfExperience: 7,
        biography: "Demo",
        specialtyIds: [await specialtyId("dermatologist")],
        languages: ["lv", "en"],
      },
      "en",
    );
    if (!result.ok) {
      throw new Error("Doctor creation failed");
    }

    const own = await getClinicDoctor(clinicA.clinicId, result.doctorId, "en");
    expect(own).toMatchObject({
      displayName: "Dr. Šķirņu Tests",
      verificationStatus: "pending",
      isShared: false,
      languages: expect.arrayContaining(["lv", "en"]),
    });
    expect(own?.slug).toMatch(/^dr-skirnu-tests-/);
    expect(await getClinicDoctor(clinicB.clinicId, result.doctorId, "en")).toBeNull();
    expect(
      (await listClinicDoctors(clinicB.clinicId, "en")).map((doctor) => doctor.id),
    ).not.toContain(result.doctorId);
    await getDatabase().delete(doctors).where(eq(doctors.id, result.doctorId));
  });

  it("rejects unknown specialties", async () => {
    const clinic = await createBookableDoctor();
    const result = await createClinicDoctor(
      clinic.clinicId,
      {
        displayName: "Dr. Nobody",
        professionalTitle: "Test",
        yearsOfExperience: null,
        biography: "",
        specialtyIds: [randomUUID()],
        languages: ["en"],
      },
      "en",
    );
    expect(result).toEqual({ ok: false, reason: "invalid_specialty" });
  });

  it("blocks edits from other clinics and to doctors shared between clinics", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const input = {
      displayName: "Dr. Renamed",
      professionalTitle: "Primary care physician",
      yearsOfExperience: 3,
      biography: "Updated",
      specialtyIds: [await specialtyId("primary-care")],
      languages: ["en" as const],
    };

    expect(await updateClinicDoctor(clinicB.clinicId, clinicA.doctorId, input, "en")).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(await updateClinicDoctor(clinicA.clinicId, clinicA.doctorId, input, "en")).toEqual({
      ok: true,
    });
    expect((await getClinicDoctor(clinicA.clinicId, clinicA.doctorId, "en"))?.displayName).toBe(
      "Dr. Renamed",
    );

    await getDatabase()
      .insert(doctorClinics)
      .values({ doctorId: clinicA.doctorId, clinicId: clinicB.clinicId });
    expect(await updateClinicDoctor(clinicA.clinicId, clinicA.doctorId, input, "en")).toEqual({
      ok: false,
      reason: "shared",
    });
    expect((await getClinicDoctor(clinicA.clinicId, clinicA.doctorId, "en"))?.isShared).toBe(true);
  });
});

describe("service management and public booking", () => {
  it("creates services only for the clinic's own doctors and matching specialties", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const primaryCare = await specialtyId("primary-care");
    const base = {
      specialtyId: primaryCare,
      name: "Video consultation",
      durationMinutes: 20,
      priceCents: 2500,
      consultationType: "video" as const,
    };

    expect(
      await createClinicService(clinicB.clinicId, { ...base, doctorId: clinicA.doctorId }),
    ).toEqual({ ok: false, reason: "doctor_not_found" });
    expect(
      await createClinicService(clinicA.clinicId, {
        ...base,
        doctorId: clinicA.doctorId,
        specialtyId: await specialtyId("dentist"),
      }),
    ).toEqual({ ok: false, reason: "specialty_mismatch" });
    expect(
      await createClinicService(clinicA.clinicId, { ...base, doctorId: clinicA.doctorId }),
    ).toEqual({ ok: true });
    expect(
      await createClinicService(clinicA.clinicId, { ...base, doctorId: clinicA.doctorId }),
    ).toEqual({ ok: false, reason: "duplicate" });
    expect(await listClinicServices(clinicB.clinicId, "en")).toHaveLength(1);
    expect(await listClinicServices(clinicA.clinicId, "en")).toHaveLength(2);
  });

  it("refuses to update another clinic's service", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const update = { name: "Hijacked", durationMinutes: 10, priceCents: 1, isActive: false };

    expect(await updateClinicService(clinicB.clinicId, clinicA.serviceId, update)).toEqual({
      ok: false,
      reason: "not_found",
    });
    const [service] = await listClinicServices(clinicA.clinicId, "en");
    expect(service).toMatchObject({ name: "Consultation", priceCents: 4000, isActive: true });
  });

  it("applies price changes to new bookings only", async () => {
    const doctor = await createBookableDoctor({ priceCents: 4000 });
    const slots = await slotsOf(doctor);
    const earlier = await bookFor(
      doctor,
      (slots.find((slot) => slot.startsAt.getTime() > Date.now() + 30 * hour) ?? slots[0])
        ?.startsAt ?? new Date(),
    );

    await updateClinicService(doctor.clinicId, doctor.serviceId, {
      name: "Consultation",
      durationMinutes: 30,
      priceCents: 6500,
      isActive: true,
    });
    const later = await bookFor(doctor, new Date((await farSlot(doctor)).getTime()));

    const rows = await getDatabase()
      .select()
      .from(appointments)
      .where(eq(appointments.doctorId, doctor.doctorId));
    expect(rows.find((row) => row.id === earlier.appointmentId)?.priceCents).toBe(4000);
    expect(rows.find((row) => row.id === later.appointmentId)?.priceCents).toBe(6500);
  });

  it("removes a deactivated service from booking immediately", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const slot = await farSlot(doctor);

    await updateClinicService(doctor.clinicId, doctor.serviceId, {
      name: "Consultation",
      durationMinutes: 30,
      priceCents: 4000,
      isActive: false,
    });

    expect(await getServiceAvailability(doctor.serviceId)).toBeNull();
    expect(
      await bookAppointment({
        userId: patient.userId,
        serviceId: doctor.serviceId,
        startsAt: slot,
        idempotencyKey: randomUUID(),
      }),
    ).toEqual({ ok: false, reason: "service_not_found" });
  });

  it("changes slot length when the duration changes", async () => {
    const doctor = await createBookableDoctor({ durationMinutes: 30 });
    await updateClinicService(doctor.clinicId, doctor.serviceId, {
      name: "Consultation",
      durationMinutes: 60,
      priceCents: 4000,
      isActive: true,
    });
    const [first] = await slotsOf(doctor);

    expect((first?.endsAt.getTime() ?? 0) - (first?.startsAt.getTime() ?? 0)).toBe(60 * 60_000);
  });
});

describe("working hours and exceptions", () => {
  async function clearRules(doctor: BookableDoctor) {
    await getDatabase()
      .delete(availabilityRules)
      .where(eq(availabilityRules.doctorId, doctor.doctorId));
  }

  it("refuses schedule changes from another clinic", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    const schedule = await listDoctorSchedule(clinicA.clinicId, clinicA.doctorId, new Date());
    const ruleId = schedule?.rules[0]?.id ?? "";

    expect(await listDoctorSchedule(clinicB.clinicId, clinicA.doctorId, new Date())).toBeNull();
    expect(
      await addScheduleRule(clinicB.clinicId, clinicA.doctorId, {
        weekday: 1,
        startMinute: 8 * 60,
        endMinute: 9 * 60,
      }),
    ).toEqual({ ok: false, reason: "doctor_not_found" });
    expect(await deleteScheduleRule(clinicB.clinicId, ruleId)).toBe(false);
    expect(
      await addScheduleException(clinicB.clinicId, clinicA.doctorId, {
        startAt: new Date(Date.now() + 48 * hour),
        endAt: new Date(Date.now() + 72 * hour),
        kind: "time_off",
      }),
    ).toEqual({ ok: false, reason: "doctor_not_found" });
    expect(
      (await listDoctorSchedule(clinicA.clinicId, clinicA.doctorId, new Date()))?.rules,
    ).toHaveLength(7);
  });

  it("changes public availability when working hours change", async () => {
    const doctor = await createBookableDoctor();
    await clearRules(doctor);
    expect(await slotsOf(doctor)).toHaveLength(0);

    const added = await addScheduleRule(doctor.clinicId, doctor.doctorId, {
      weekday: 3,
      startMinute: 10 * 60,
      endMinute: 12 * 60,
    });
    const slots = await slotsOf(doctor);

    expect(added).toEqual({ ok: true });
    expect(slots.length).toBeGreaterThan(0);
    for (const slot of slots) {
      expect(new Date(slot.startsAt).getUTCDay()).toBe(3);
      expect(localMinuteOfDay(slot.startsAt, timeZone)).toBeGreaterThanOrEqual(10 * 60);
      expect(localMinuteOfDay(slot.startsAt, timeZone)).toBeLessThan(12 * 60);
    }

    const schedule = await listDoctorSchedule(doctor.clinicId, doctor.doctorId, new Date());
    await deleteScheduleRule(doctor.clinicId, schedule?.rules[0]?.id ?? "");
    expect(await slotsOf(doctor)).toHaveLength(0);
  });

  it("rejects overlapping working hours on the same day", async () => {
    const doctor = await createBookableDoctor();
    await clearRules(doctor);
    const first = { weekday: 2, startMinute: 9 * 60, endMinute: 12 * 60 };

    expect(await addScheduleRule(doctor.clinicId, doctor.doctorId, first)).toEqual({ ok: true });
    expect(
      await addScheduleRule(doctor.clinicId, doctor.doctorId, {
        weekday: 2,
        startMinute: 11 * 60,
        endMinute: 13 * 60,
      }),
    ).toEqual({ ok: false, reason: "overlap" });
    expect(
      await addScheduleRule(doctor.clinicId, doctor.doctorId, {
        weekday: 2,
        startMinute: 12 * 60,
        endMinute: 14 * 60,
      }),
    ).toEqual({ ok: true });
  });

  it("blocks slots during time off, reports affected appointments, and restores them when removed", async () => {
    const doctor = await createBookableDoctor();
    const slot = await farSlot(doctor);
    await bookFor(doctor, slot);
    const blockStart = new Date(slot.getTime() - hour);
    const blockEnd = new Date(slot.getTime() + 2 * hour);
    const target = new Date(slot.getTime() + 60 * 60_000);

    const added = await addScheduleException(doctor.clinicId, doctor.doctorId, {
      startAt: blockStart,
      endAt: blockEnd,
      kind: "time_off",
    });
    const blocked = (await slotsOf(doctor)).map((candidate) => candidate.startsAt.getTime());

    expect(added).toEqual({ ok: true, affectedAppointments: 1 });
    expect(blocked).not.toContain(target.getTime());

    const schedule = await listDoctorSchedule(doctor.clinicId, doctor.doctorId, new Date());
    const exception = schedule?.exceptions[0];
    expect(exception?.kind).toBe("time_off");
    expect(await deleteScheduleException(doctor.clinicId, exception?.id ?? "")).toBe(true);
    expect((await slotsOf(doctor)).map((candidate) => candidate.startsAt.getTime())).toContain(
      target.getTime(),
    );
  });

  it("refuses to delete another clinic's exception", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();
    await addScheduleException(clinicA.clinicId, clinicA.doctorId, {
      startAt: new Date(Date.now() + 48 * hour),
      endAt: new Date(Date.now() + 49 * hour),
      kind: "holiday",
    });
    const schedule = await listDoctorSchedule(clinicA.clinicId, clinicA.doctorId, new Date());
    const id = schedule?.exceptions[0]?.id ?? "";

    expect(await deleteScheduleException(clinicB.clinicId, id)).toBe(false);
    expect(
      (await listDoctorSchedule(clinicA.clinicId, clinicA.doctorId, new Date()))?.exceptions,
    ).toHaveLength(1);
  });
});

describe("clinic profile and overview", () => {
  it("updates only the addressed clinic", async () => {
    const clinicA = await createBookableDoctor();
    const clinicB = await createBookableDoctor();

    const updated = await updateClinicProfile(clinicA.clinicId, {
      displayName: "Renamed Clinic",
      address: "Jauna iela 5",
      contactPhone: "+371 20 000 999",
      contactEmail: null,
    });

    expect(updated).toBe(true);
    expect(await getClinicProfileDetails(clinicA.clinicId)).toMatchObject({
      displayName: "Renamed Clinic",
      address: "Jauna iela 5",
      contactEmail: null,
    });
    expect((await getClinicProfileDetails(clinicB.clinicId))?.displayName).not.toBe(
      "Renamed Clinic",
    );
  });

  it("counts doctors, services and upcoming appointments for one clinic", async () => {
    const doctor = await createBookableDoctor();
    const other = await createBookableDoctor();
    await bookFor(doctor, await farSlot(doctor));
    await bookFor(other, await farSlot(other));
    const now = new Date();

    const overview = await getClinicOverview(
      doctor.clinicId,
      { from: new Date(now.getTime() - hour), to: new Date(now.getTime() + hour) },
      { from: now, to: new Date(now.getTime() + 7 * 24 * hour) },
    );

    expect(overview.doctorCount).toBe(1);
    expect(overview.activeServiceCount).toBe(1);
    expect(overview.appointmentsToday).toBe(0);
    expect(overview.appointmentsNextSevenDays).toBe(1);
    const rows = await getDatabase()
      .select()
      .from(appointments)
      .where(and(eq(appointments.clinicId, doctor.clinicId)));
    expect(rows).toHaveLength(1);
  });
});
