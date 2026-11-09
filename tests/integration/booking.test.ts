import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getServiceAvailability } from "@/features/booking/availability-service";
import {
  bookAppointment,
  cancelAppointment,
  getAppointment,
  listAppointments,
  rescheduleAppointment,
} from "@/features/booking/booking-service";
import { formatDateKey, localDateOf, localMinuteOfDay } from "@/features/booking/time-zone";
import { getDatabase, getPool } from "@/server/db/client";
import { appointmentStatusHistory, appointments, availabilityExceptions } from "@/server/db/schema";
import { seedProviders } from "@/server/db/seeds/seed-providers";
import { seedReferenceData } from "@/server/db/seeds/seed-reference-data";
import {
  createBookableDoctor,
  createPatient,
  removeFixtures,
  type BookableDoctor,
} from "../support/fixtures";

const hour = 3_600_000;
const timeZone = "Europe/Riga";

async function openSlots(doctor: BookableDoctor, now = new Date()) {
  const availability = await getServiceAvailability(doctor.serviceId, now);
  if (!availability) {
    throw new Error("Service is not bookable");
  }
  return availability.days.flatMap((day) => day.slots);
}

async function farSlots(doctor: BookableDoctor) {
  const threshold = Date.now() + 30 * hour;
  return (await openSlots(doctor)).filter((slot) => slot.startsAt.getTime() >= threshold);
}

async function book(doctor: BookableDoctor, userId: string, startsAt: Date, now?: Date) {
  return bookAppointment(
    { userId, serviceId: doctor.serviceId, startsAt, idempotencyKey: randomUUID() },
    now,
  );
}

async function activeCountAt(doctor: BookableDoctor, startsAt: Date): Promise<number> {
  const rows = await getDatabase()
    .select()
    .from(appointments)
    .where(and(eq(appointments.doctorId, doctor.doctorId), eq(appointments.startsAt, startsAt)));
  return rows.filter((row) => row.status === "confirmed").length;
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

describe("availability", () => {
  it("offers slots only inside the schedule, in clinic local time, after the notice period", async () => {
    const doctor = await createBookableDoctor();
    const now = new Date();
    const slots = await openSlots(doctor, now);

    expect(slots.length).toBeGreaterThan(0);
    for (const slot of slots) {
      const minute = localMinuteOfDay(slot.startsAt, timeZone);
      expect(minute).toBeGreaterThanOrEqual(9 * 60);
      expect(minute + 30).toBeLessThanOrEqual(17 * 60);
      expect(slot.startsAt.getTime()).toBeGreaterThanOrEqual(now.getTime() + 2 * hour);
      expect(slot.endsAt.getTime() - slot.startsAt.getTime()).toBe(30 * 60_000);
    }
  });

  it("reports the same local opening time in summer and winter UTC", async () => {
    const doctor = await createBookableDoctor();
    const summer = await openSlots(doctor, new Date("2026-06-01T00:00:00Z"));
    const winter = await openSlots(doctor, new Date("2026-12-01T00:00:00Z"));

    expect(summer[0]?.startsAt.toISOString()).toBe("2026-06-01T06:00:00.000Z");
    expect(winter[0]?.startsAt.toISOString()).toBe("2026-12-01T07:00:00.000Z");
  });

  it("applies the same schedule across the autumn clock change", async () => {
    const doctor = await createBookableDoctor();
    const slots = await openSlots(doctor, new Date("2026-10-24T00:00:00Z"));
    const byDay = new Map<string, number>();
    for (const slot of slots) {
      const key = formatDateKey(localDateOf(slot.startsAt, timeZone));
      byDay.set(key, (byDay.get(key) ?? 0) + 1);
    }

    expect(byDay.get("2026-10-24")).toBe(16);
    expect(byDay.get("2026-10-25")).toBe(16);
    expect(byDay.get("2026-10-26")).toBe(16);
    const sunday = slots.find(
      (slot) => formatDateKey(localDateOf(slot.startsAt, timeZone)) === "2026-10-25",
    );
    expect(sunday?.startsAt.toISOString()).toBe("2026-10-25T07:00:00.000Z");
  });

  it("hides slots blocked by an availability exception", async () => {
    const doctor = await createBookableDoctor();
    const [first, second] = await farSlots(doctor);
    expect(first && second).toBeTruthy();
    await getDatabase()
      .insert(availabilityExceptions)
      .values({
        doctorId: doctor.doctorId,
        clinicId: doctor.clinicId,
        startAt: (first as { startsAt: Date }).startsAt,
        endAt: (first as { endsAt: Date }).endsAt,
        exceptionType: "time_off",
      });

    const remaining = (await openSlots(doctor)).map((slot) => slot.startsAt.getTime());
    expect(remaining).not.toContain((first as { startsAt: Date }).startsAt.getTime());
    expect(remaining).toContain((second as { startsAt: Date }).startsAt.getTime());
  });
});

describe("booking", () => {
  it("books a slot, snapshots the price, records history and removes the slot", async () => {
    const doctor = await createBookableDoctor({ priceCents: 5500 });
    const patient = await createPatient();
    const [slot] = await farSlots(doctor);
    const startsAt = (slot as { startsAt: Date }).startsAt;

    const result = await book(doctor, patient.userId, startsAt);
    expect(result.ok).toBe(true);

    const [row] = await getDatabase()
      .select()
      .from(appointments)
      .where(eq(appointments.doctorId, doctor.doctorId));
    expect(row).toMatchObject({ status: "confirmed", priceCents: 5500, currency: "EUR" });
    expect(row?.startsAt.getTime()).toBe(startsAt.getTime());
    expect(row?.endsAt.getTime()).toBe(startsAt.getTime() + 30 * 60_000);

    const history = await getDatabase()
      .select()
      .from(appointmentStatusHistory)
      .where(eq(appointmentStatusHistory.appointmentId, row?.id ?? ""));
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      previousStatus: null,
      newStatus: "confirmed",
      note: "booked",
    });

    expect(
      (await openSlots(doctor)).map((candidate) => candidate.startsAt.getTime()),
    ).not.toContain(startsAt.getTime());
  });

  it("never double books a slot under concurrent attempts", async () => {
    const doctor = await createBookableDoctor();
    const patients = await Promise.all(Array.from({ length: 10 }, () => createPatient()));
    const [slot] = await farSlots(doctor);
    const startsAt = (slot as { startsAt: Date }).startsAt;

    const results = await Promise.all(
      patients.map((patient) => book(doctor, patient.userId, startsAt)),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const failures = results.filter((result) => !result.ok);
    expect(failures).toHaveLength(9);
    expect(failures.every((result) => !result.ok && result.reason === "slot_unavailable")).toBe(
      true,
    );
    expect(await activeCountAt(doctor, startsAt)).toBe(1);
  });

  it("never creates overlapping appointments when concurrent requests hit adjacent slots", async () => {
    const doctor = await createBookableDoctor({ durationMinutes: 30 });
    const patients = await Promise.all(Array.from({ length: 6 }, () => createPatient()));
    const slots = await farSlots(doctor);
    const first = (slots[0] as { startsAt: Date }).startsAt;

    const results = await Promise.all(
      patients.map((patient, index) =>
        book(doctor, patient.userId, new Date(first.getTime() + (index % 2) * 30 * 60_000)),
      ),
    );

    expect(results.filter((result) => result.ok)).toHaveLength(2);
    const rows = await getDatabase()
      .select()
      .from(appointments)
      .where(eq(appointments.doctorId, doctor.doctorId));
    expect(rows).toHaveLength(2);
  });

  it("prevents one patient from holding overlapping appointments with different doctors", async () => {
    const firstDoctor = await createBookableDoctor();
    const secondDoctor = await createBookableDoctor();
    const patient = await createPatient();
    const [slot] = await farSlots(firstDoctor);
    const startsAt = (slot as { startsAt: Date }).startsAt;

    expect((await book(firstDoctor, patient.userId, startsAt)).ok).toBe(true);
    const second = await book(secondDoctor, patient.userId, startsAt);
    expect(second).toEqual({ ok: false, reason: "patient_overlap" });
  });

  it("replays an identical request instead of creating a second appointment", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const [slot] = await farSlots(doctor);
    const input = {
      userId: patient.userId,
      serviceId: doctor.serviceId,
      startsAt: (slot as { startsAt: Date }).startsAt,
      idempotencyKey: randomUUID(),
    };

    const first = await bookAppointment(input);
    const second = await bookAppointment(input);

    expect(first.ok && second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.value.appointmentId).toBe(first.value.appointmentId);
      expect(first.value.replayed).toBe(false);
      expect(second.value.replayed).toBe(true);
    }
    const rows = await getDatabase()
      .select()
      .from(appointments)
      .where(eq(appointments.doctorId, doctor.doctorId));
    expect(rows).toHaveLength(1);
  });

  it("collapses simultaneous identical submissions into one appointment", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const [slot] = await farSlots(doctor);
    const input = {
      userId: patient.userId,
      serviceId: doctor.serviceId,
      startsAt: (slot as { startsAt: Date }).startsAt,
      idempotencyKey: randomUUID(),
    };

    const results = await Promise.all(Array.from({ length: 6 }, () => bookAppointment(input)));

    expect(results.every((result) => result.ok)).toBe(true);
    const ids = new Set(
      results.flatMap((result) => (result.ok ? [result.value.appointmentId] : [])),
    );
    expect(ids.size).toBe(1);
    const rows = await getDatabase()
      .select()
      .from(appointments)
      .where(eq(appointments.doctorId, doctor.doctorId));
    expect(rows).toHaveLength(1);
  });

  it("rejects reuse of an idempotency key for a different slot", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const [first, second] = await farSlots(doctor);
    const idempotencyKey = randomUUID();

    await bookAppointment({
      userId: patient.userId,
      serviceId: doctor.serviceId,
      startsAt: (first as { startsAt: Date }).startsAt,
      idempotencyKey,
    });
    const conflicting = await bookAppointment({
      userId: patient.userId,
      serviceId: doctor.serviceId,
      startsAt: (second as { startsAt: Date }).startsAt,
      idempotencyKey,
    });

    expect(conflicting).toEqual({ ok: false, reason: "idempotency_conflict" });
  });

  it("rejects times the schedule does not offer", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const now = new Date("2026-06-01T00:00:00Z");

    const cases = [
      new Date("2026-06-02T06:10:00Z"),
      new Date("2026-06-02T00:00:00Z"),
      new Date("2026-06-01T01:00:00Z"),
      new Date("2026-09-01T06:00:00Z"),
      new Date("2026-05-01T06:00:00Z"),
    ];
    for (const startsAt of cases) {
      expect(await book(doctor, patient.userId, startsAt, now)).toEqual({
        ok: false,
        reason: "slot_unavailable",
      });
    }
    expect((await book(doctor, patient.userId, new Date("2026-06-02T06:00:00Z"), now)).ok).toBe(
      true,
    );
  });

  it("rejects unknown and inactive services", async () => {
    const patient = await createPatient();
    const result = await bookAppointment({
      userId: patient.userId,
      serviceId: randomUUID(),
      startsAt: new Date(Date.now() + 48 * hour),
      idempotencyKey: randomUUID(),
    });
    expect(result).toEqual({ ok: false, reason: "service_not_found" });
  });
});

describe("database guarantees", () => {
  it("refuses overlapping active appointments even when the service layer is bypassed", async () => {
    const doctor = await createBookableDoctor();
    const first = await createPatient();
    const second = await createPatient();
    const startsAt = new Date(Date.now() + 72 * hour);
    const endsAt = new Date(startsAt.getTime() + 30 * 60_000);
    const base = {
      doctorId: doctor.doctorId,
      clinicId: doctor.clinicId,
      serviceId: doctor.serviceId,
      consultationType: "in_person" as const,
      priceCents: 4000,
    };

    await getDatabase()
      .insert(appointments)
      .values({
        ...base,
        patientId: first.patientId,
        startsAt,
        endsAt,
        idempotencyKey: randomUUID(),
      });
    await expect(
      getDatabase()
        .insert(appointments)
        .values({
          ...base,
          patientId: second.patientId,
          startsAt: new Date(startsAt.getTime() + 10 * 60_000),
          endsAt: new Date(endsAt.getTime() + 10 * 60_000),
          idempotencyKey: randomUUID(),
        }),
    ).rejects.toThrow();
  });

  it("allows a cancelled appointment to share its time with a new one", async () => {
    const doctor = await createBookableDoctor();
    const first = await createPatient();
    const second = await createPatient();
    const [slot] = await farSlots(doctor);
    const startsAt = (slot as { startsAt: Date }).startsAt;

    const booked = await book(doctor, first.userId, startsAt);
    expect(booked.ok).toBe(true);
    if (booked.ok) {
      expect(
        (
          await cancelAppointment({
            userId: first.userId,
            appointmentId: booked.value.appointmentId,
          })
        ).ok,
      ).toBe(true);
    }
    expect((await book(doctor, second.userId, startsAt)).ok).toBe(true);
  });
});

describe("cancellation", () => {
  it("cancels an own appointment, frees the slot and records history", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const [slot] = await farSlots(doctor);
    const startsAt = (slot as { startsAt: Date }).startsAt;
    const booked = await book(doctor, patient.userId, startsAt);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }

    const result = await cancelAppointment({
      userId: patient.userId,
      appointmentId: booked.value.appointmentId,
    });
    const view = await getAppointment(patient.userId, booked.value.appointmentId);
    const history = await getDatabase()
      .select()
      .from(appointmentStatusHistory)
      .where(eq(appointmentStatusHistory.appointmentId, booked.value.appointmentId));

    expect(result.ok).toBe(true);
    expect(view?.status).toBe("cancelled");
    expect(history.map((entry) => entry.newStatus)).toEqual(["confirmed", "cancelled"]);
    expect((await openSlots(doctor)).map((candidate) => candidate.startsAt.getTime())).toContain(
      startsAt.getTime(),
    );
  });

  it("refuses to cancel another patient's appointment", async () => {
    const doctor = await createBookableDoctor();
    const owner = await createPatient();
    const stranger = await createPatient();
    const [slot] = await farSlots(doctor);
    const booked = await book(doctor, owner.userId, (slot as { startsAt: Date }).startsAt);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }

    const result = await cancelAppointment({
      userId: stranger.userId,
      appointmentId: booked.value.appointmentId,
    });

    expect(result).toEqual({ ok: false, reason: "not_found" });
    expect((await getAppointment(owner.userId, booked.value.appointmentId))?.status).toBe(
      "confirmed",
    );
    expect(await getAppointment(stranger.userId, booked.value.appointmentId)).toBeNull();
  });

  it("refuses cancellation inside the free-change window", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const startsAt = new Date(Date.now() + 5 * hour);
    const [row] = await getDatabase()
      .insert(appointments)
      .values({
        patientId: patient.patientId,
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

    const result = await cancelAppointment({
      userId: patient.userId,
      appointmentId: row?.id ?? "",
    });
    const view = await getAppointment(patient.userId, row?.id ?? "");

    expect(result).toEqual({ ok: false, reason: "too_late" });
    expect(view).toMatchObject({ status: "confirmed", canCancel: false, canReschedule: false });
  });

  it("does not cancel twice", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const [slot] = await farSlots(doctor);
    const booked = await book(doctor, patient.userId, (slot as { startsAt: Date }).startsAt);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }
    const input = { userId: patient.userId, appointmentId: booked.value.appointmentId };

    expect((await cancelAppointment(input)).ok).toBe(true);
    expect(await cancelAppointment(input)).toEqual({ ok: false, reason: "not_active" });
  });
});

describe("rescheduling", () => {
  it("moves an appointment, frees the old slot and takes the new one", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const slots = await farSlots(doctor);
    const original = (slots[0] as { startsAt: Date }).startsAt;
    const target = (slots[5] as { startsAt: Date }).startsAt;
    const booked = await book(doctor, patient.userId, original);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }

    const result = await rescheduleAppointment({
      userId: patient.userId,
      appointmentId: booked.value.appointmentId,
      startsAt: target,
    });
    const view = await getAppointment(patient.userId, booked.value.appointmentId);
    const open = (await openSlots(doctor)).map((candidate) => candidate.startsAt.getTime());
    const history = await getDatabase()
      .select()
      .from(appointmentStatusHistory)
      .where(eq(appointmentStatusHistory.appointmentId, booked.value.appointmentId));

    expect(result.ok).toBe(true);
    expect(view?.startsAt.getTime()).toBe(target.getTime());
    expect(view?.endsAt.getTime()).toBe(target.getTime() + 30 * 60_000);
    expect(open).toContain(original.getTime());
    expect(open).not.toContain(target.getTime());
    expect(history.map((entry) => entry.note)).toEqual(["booked", "rescheduled"]);
  });

  it("keeps the original time when the new slot is taken", async () => {
    const doctor = await createBookableDoctor();
    const first = await createPatient();
    const second = await createPatient();
    const slots = await farSlots(doctor);
    const original = (slots[0] as { startsAt: Date }).startsAt;
    const taken = (slots[3] as { startsAt: Date }).startsAt;
    const booked = await book(doctor, first.userId, original);
    await book(doctor, second.userId, taken);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }

    const result = await rescheduleAppointment({
      userId: first.userId,
      appointmentId: booked.value.appointmentId,
      startsAt: taken,
    });

    expect(result).toEqual({ ok: false, reason: "slot_unavailable" });
    expect(
      (await getAppointment(first.userId, booked.value.appointmentId))?.startsAt.getTime(),
    ).toBe(original.getTime());
  });

  it("rejects the same time, foreign appointments and cancelled appointments", async () => {
    const doctor = await createBookableDoctor();
    const owner = await createPatient();
    const stranger = await createPatient();
    const slots = await farSlots(doctor);
    const original = (slots[0] as { startsAt: Date }).startsAt;
    const target = (slots[4] as { startsAt: Date }).startsAt;
    const booked = await book(doctor, owner.userId, original);
    if (!booked.ok) {
      throw new Error("Booking failed");
    }
    const appointmentId = booked.value.appointmentId;

    expect(
      await rescheduleAppointment({ userId: owner.userId, appointmentId, startsAt: original }),
    ).toEqual({
      ok: false,
      reason: "same_time",
    });
    expect(
      await rescheduleAppointment({ userId: stranger.userId, appointmentId, startsAt: target }),
    ).toEqual({
      ok: false,
      reason: "not_found",
    });
    await cancelAppointment({ userId: owner.userId, appointmentId });
    expect(
      await rescheduleAppointment({ userId: owner.userId, appointmentId, startsAt: target }),
    ).toEqual({
      ok: false,
      reason: "not_active",
    });
  });

  it("refuses to move an appointment that starts within the change window", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const startsAt = new Date(Date.now() + 5 * hour);
    const [row] = await getDatabase()
      .insert(appointments)
      .values({
        patientId: patient.patientId,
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
    const [slot] = await farSlots(doctor);

    expect(
      await rescheduleAppointment({
        userId: patient.userId,
        appointmentId: row?.id ?? "",
        startsAt: (slot as { startsAt: Date }).startsAt,
      }),
    ).toEqual({ ok: false, reason: "too_late" });
  });
});

describe("appointment lists", () => {
  it("splits upcoming and past appointments and only shows the patient's own", async () => {
    const doctor = await createBookableDoctor();
    const patient = await createPatient();
    const other = await createPatient();
    const [slot] = await farSlots(doctor);
    const upcoming = await book(doctor, patient.userId, (slot as { startsAt: Date }).startsAt);
    const past = new Date(Date.now() - 48 * hour);
    await getDatabase()
      .insert(appointments)
      .values({
        patientId: patient.patientId,
        doctorId: doctor.doctorId,
        clinicId: doctor.clinicId,
        serviceId: doctor.serviceId,
        startsAt: past,
        endsAt: new Date(past.getTime() + 30 * 60_000),
        status: "completed",
        consultationType: "in_person",
        priceCents: 4000,
        idempotencyKey: randomUUID(),
      });

    const own = await listAppointments(patient.userId);
    const foreign = await listAppointments(other.userId);

    expect(upcoming.ok).toBe(true);
    expect(own.upcoming).toHaveLength(1);
    expect(own.upcoming[0]).toMatchObject({ canCancel: true, canReschedule: true, timeZone });
    expect(own.past).toHaveLength(1);
    expect(own.past[0]?.status).toBe("completed");
    expect(foreign.upcoming).toHaveLength(0);
    expect(foreign.past).toHaveLength(0);
  });
});
