"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/fields";
import { Link } from "@/i18n/navigation";
import { bookAppointmentAction, type BookingFormState } from "../actions";

type ConfirmBookingFormProps = {
  serviceId: string;
  startsAt: string;
  idempotencyKey: string;
  doctorHref: string;
};

const initialState: BookingFormState = { error: null };

export function ConfirmBookingForm({
  serviceId,
  startsAt,
  idempotencyKey,
  doctorHref,
}: ConfirmBookingFormProps) {
  const t = useTranslations("Booking.review");
  const errors = useTranslations("Booking.errors");
  const [state, action, isPending] = useActionState(bookAppointmentAction, initialState);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="serviceId" value={serviceId} />
      <input type="hidden" name="startsAt" value={startsAt} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {state.error ? <FormNotice tone="error">{errors(state.error)}</FormNotice> : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? t("confirming") : t("confirm")}
        </Button>
        <Button asChild variant="secondary">
          <Link href={doctorHref}>{t("chooseAnother")}</Link>
        </Button>
      </div>
    </form>
  );
}
