import { getDatabase } from "@/server/db/client";
import {
  findServiceContext,
  loadBatchScheduleInputs,
  loadScheduleInputs,
  type Executor,
} from "./booking-repository";
import { bookingPolicy } from "./policy";
import { generateSlots, type Slot } from "./slots";
import { formatDateKey, localDateOf } from "./time-zone";
import type { NextAvailability, ServiceContext } from "./types";

const dayInMilliseconds = 86_400_000;

export type DaySlots = { date: string; slots: Slot[] };

export type ServiceAvailability = { context: ServiceContext; days: DaySlots[] };

export async function getServiceAvailability(
  serviceId: string,
  now: Date = new Date(),
  days: number = bookingPolicy.searchHorizonDays,
): Promise<ServiceAvailability | null> {
  const executor = getDatabase();
  const context = await findServiceContext(executor, serviceId, { requireActive: true });
  if (!context) {
    return null;
  }

  const inputs = await loadScheduleInputs(executor, context, {
    start: new Date(now.getTime() - dayInMilliseconds),
    end: new Date(now.getTime() + (days + 2) * dayInMilliseconds),
  });
  const slots = generateSlots({
    ...inputs,
    durationMinutes: context.durationMinutes,
    timeZone: context.timeZone,
    fromDate: localDateOf(now, context.timeZone),
    dayCount: days,
    now,
  });

  const byDate = new Map<string, Slot[]>();
  for (const slot of slots) {
    const key = formatDateKey(localDateOf(slot.startsAt, context.timeZone));
    byDate.set(key, [...(byDate.get(key) ?? []), slot]);
  }

  return {
    context,
    days: [...byDate.entries()].map(([date, daySlots]) => ({ date, slots: daySlots })),
  };
}

export async function isSlotBookable(
  executor: Executor,
  context: ServiceContext,
  startsAt: Date,
  now: Date,
  excludeAppointmentId?: string,
): Promise<boolean> {
  const inputs = await loadScheduleInputs(
    executor,
    context,
    {
      start: new Date(startsAt.getTime() - dayInMilliseconds),
      end: new Date(startsAt.getTime() + 2 * dayInMilliseconds),
    },
    excludeAppointmentId,
  );
  const slots = generateSlots({
    ...inputs,
    durationMinutes: context.durationMinutes,
    timeZone: context.timeZone,
    fromDate: localDateOf(startsAt, context.timeZone),
    dayCount: 1,
    now,
  });
  return slots.some((slot) => slot.startsAt.getTime() === startsAt.getTime());
}

export async function getNextAvailabilityByDoctor(
  doctorIds: string[],
  now: Date = new Date(),
): Promise<Map<string, NextAvailability>> {
  const result = new Map<string, NextAvailability>();
  if (doctorIds.length === 0) {
    return result;
  }

  const inputs = await loadBatchScheduleInputs(doctorIds, {
    start: new Date(now.getTime() - dayInMilliseconds),
    end: new Date(now.getTime() + (bookingPolicy.nextAvailabilityDays + 2) * dayInMilliseconds),
  });

  for (const offering of inputs.offerings) {
    const slots = generateSlots({
      rules: inputs.rules.filter(
        (rule) => rule.doctorId === offering.doctorId && rule.clinicId === offering.clinicId,
      ),
      exceptions: inputs.exceptions.filter(
        (exception) =>
          exception.doctorId === offering.doctorId && exception.clinicId === offering.clinicId,
      ),
      booked: inputs.booked.filter((booking) => booking.doctorId === offering.doctorId),
      durationMinutes: offering.durationMinutes,
      timeZone: offering.timeZone,
      fromDate: localDateOf(now, offering.timeZone),
      dayCount: bookingPolicy.nextAvailabilityDays,
      now,
    });
    const first = slots[0];
    const current = result.get(offering.doctorId);
    if (first && (!current || first.startsAt < current.startsAt)) {
      result.set(offering.doctorId, { startsAt: first.startsAt, timeZone: offering.timeZone });
    }
  }

  return result;
}

export async function previewBooking(
  serviceId: string,
  startsAt: Date,
  now: Date = new Date(),
): Promise<{ context: ServiceContext; isBookable: boolean } | null> {
  const executor = getDatabase();
  const context = await findServiceContext(executor, serviceId, { requireActive: true });
  if (!context) {
    return null;
  }
  return { context, isBookable: await isSlotBookable(executor, context, startsAt, now) };
}
