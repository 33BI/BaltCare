import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/fields";
import { previewBooking } from "@/features/booking/availability-service";
import { AppointmentDetails } from "@/features/booking/components/appointment-details";
import { ConfirmBookingForm } from "@/features/booking/components/confirm-booking-form";
import { first, parseInstant, parseUuid } from "@/features/booking/params";
import { bookingPolicy } from "@/features/booking/policy";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type BookPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<BookPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Booking.review" });
  return { title: t("title"), robots: { index: false } };
}

export default async function BookPage({ params, searchParams }: BookPageProps) {
  const locale = await resolveLocale(params);
  const query = await searchParams;
  const serviceId = parseUuid(first(query["service"]));
  const startsAt = parseInstant(first(query["start"]));
  if (!serviceId || !startsAt) {
    notFound();
  }

  const instant = startsAt.toISOString();
  await requirePatient(locale, `/book?service=${serviceId}&start=${encodeURIComponent(instant)}`);
  const preview = await previewBooking(serviceId, startsAt);
  if (!preview) {
    notFound();
  }
  const { context, isBookable } = preview;
  const t = await getTranslations("Booking.review");
  const errors = await getTranslations("Booking.errors");
  const doctorHref = `/doctors/${context.doctor.slug}?service=${serviceId}`;

  return (
    <PageContainer className="max-w-3xl space-y-6 py-8 lg:py-12">
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <AppointmentDetails
        startsAt={startsAt}
        timeZone={context.timeZone}
        doctorName={context.doctor.displayName}
        doctorTitle={context.doctor.professionalTitle}
        clinicName={context.clinic.displayName}
        address={context.clinic.address}
        cityName={context.clinic.cityName}
        serviceName={context.serviceName}
        durationMinutes={context.durationMinutes}
        consultationType={context.consultationType}
        priceCents={context.priceCents}
      />
      <p className="text-sm text-ink-muted">
        {t("policy", { hours: bookingPolicy.cancellationWindowHours })}
      </p>
      {isBookable ? (
        <ConfirmBookingForm
          serviceId={serviceId}
          startsAt={instant}
          idempotencyKey={randomUUID()}
          doctorHref={doctorHref}
        />
      ) : (
        <div className="space-y-4">
          <FormNotice tone="error">{errors("slot_unavailable")}</FormNotice>
          <Button asChild>
            <Link href={doctorHref}>{t("chooseAnother")}</Link>
          </Button>
        </div>
      )}
    </PageContainer>
  );
}
