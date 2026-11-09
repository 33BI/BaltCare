"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { getCurrentUser, redirectToLogin } from "@/server/auth/session";
import {
  notifyAppointmentCancelled,
  notifyAppointmentRescheduled,
  notifyBookingConfirmed,
} from "@/features/notifications/appointment-notifications";
import { bookAppointment, cancelAppointment, rescheduleAppointment } from "./booking-service";
import type { ChangeError } from "./params";

export type BookingFormState = { error: ChangeError | "unauthorized" | null };

const bookingSchema = z.object({
  serviceId: z.uuid(),
  startsAt: z.iso.datetime(),
  idempotencyKey: z.uuid(),
});

const cancelSchema = z.object({ appointmentId: z.uuid() });

const rescheduleSchema = z.object({ appointmentId: z.uuid(), startsAt: z.iso.datetime() });

export async function bookAppointmentAction(
  _previous: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "patient") {
    return { error: "unauthorized" };
  }
  const input = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!input.success) {
    return { error: "invalid" };
  }

  const result = await bookAppointment({
    userId: user.id,
    serviceId: input.data.serviceId,
    startsAt: new Date(input.data.startsAt),
    idempotencyKey: input.data.idempotencyKey,
  });
  if (!result.ok) {
    return { error: result.reason };
  }
  const locale = await getLocale();
  const { appointmentId, replayed } = result.value;
  if (!replayed) {
    after(() => notifyBookingConfirmed(appointmentId));
  }
  redirect(`/${locale}/account/appointments/${appointmentId}?notice=booked`);
}

export async function cancelAppointmentAction(formData: FormData): Promise<void> {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user || user.role !== "patient") {
    return redirectToLogin(locale);
  }
  const input = cancelSchema.safeParse(Object.fromEntries(formData));
  if (!input.success) {
    redirect(`/${locale}/account/appointments`);
  }

  const result = await cancelAppointment({
    userId: user.id,
    appointmentId: input.data.appointmentId,
  });
  const target = `/${locale}/account/appointments/${input.data.appointmentId}`;
  if (result.ok) {
    after(() => notifyAppointmentCancelled(input.data.appointmentId, "patient"));
  }
  redirect(result.ok ? `${target}?notice=cancelled` : `${target}?error=${result.reason}`);
}

export async function rescheduleAppointmentAction(formData: FormData): Promise<void> {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user || user.role !== "patient") {
    return redirectToLogin(locale);
  }
  const input = rescheduleSchema.safeParse(Object.fromEntries(formData));
  if (!input.success) {
    redirect(`/${locale}/account/appointments`);
  }

  const result = await rescheduleAppointment({
    userId: user.id,
    appointmentId: input.data.appointmentId,
    startsAt: new Date(input.data.startsAt),
  });
  const detail = `/${locale}/account/appointments/${input.data.appointmentId}`;
  if (result.ok) {
    after(() => notifyAppointmentRescheduled(input.data.appointmentId));
  }
  redirect(
    result.ok ? `${detail}?notice=rescheduled` : `${detail}/reschedule?error=${result.reason}`,
  );
}
