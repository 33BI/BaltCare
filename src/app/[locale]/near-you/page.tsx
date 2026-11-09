import { CalendarCheck, LocateFixed, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { formatShortDateTime } from "@/features/booking/format";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { NearYouMap, type NearYouClinic } from "@/features/map/components/near-you-map";
import { parseSearchCriteria } from "@/features/search/search-criteria";
import { resolveLocale } from "@/i18n/locale";
import { getEnvironment } from "@/lib/env";
import { formatEuroCents } from "@/lib/money";

export const dynamic = "force-dynamic";

type NearYouPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: NearYouPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "NearYou" });
  return { title: t("title"), description: t("text") };
}

type ClinicAccumulator = NearYouClinic & { minCents: number };

export default async function NearYouPage({ params }: NearYouPageProps) {
  const locale = await resolveLocale(params);
  const [t, result] = await Promise.all([
    getTranslations("NearYou"),
    searchDoctors(parseSearchCriteria({}), locale, 100),
  ]);

  const byClinic = new Map<string, ClinicAccumulator>();
  for (const doctor of result.items) {
    if (!doctor.clinic) {
      continue;
    }
    const existing: ClinicAccumulator = byClinic.get(doctor.clinic.slug) ?? {
      slug: doctor.clinic.slug,
      name: doctor.clinic.displayName,
      city: doctor.clinic.cityName,
      latitude: doctor.clinic.latitude,
      longitude: doctor.clinic.longitude,
      minPriceLabel: "",
      minCents: Number.POSITIVE_INFINITY,
      doctors: [],
    };
    existing.minCents = Math.min(existing.minCents, doctor.fromPriceCents);
    existing.doctors.push({
      slug: doctor.slug,
      name: doctor.displayName,
      specialty: doctor.specialtyNames[0] ?? doctor.professionalTitle,
      rating: doctor.rating
        ? new Intl.NumberFormat(locale, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }).format(doctor.rating.average)
        : null,
      priceLabel: formatEuroCents(doctor.fromPriceCents, locale),
      nextAvailable: doctor.nextAvailable
        ? formatShortDateTime(doctor.nextAvailable.startsAt, locale, doctor.nextAvailable.timeZone)
        : null,
    });
    byClinic.set(doctor.clinic.slug, existing);
  }
  const apiKey = getEnvironment().GOOGLE_MAPS_API_KEY;
  const nonce = (await headers()).get("x-nonce") ?? "";
  const google = apiKey ? { apiKey, nonce, language: locale } : undefined;
  const clinics: NearYouClinic[] = [...byClinic.values()].map(({ minCents, ...clinic }) => ({
    ...clinic,
    minPriceLabel: formatEuroCents(minCents, locale),
  }));

  const steps = [
    { key: "one", icon: LocateFixed },
    { key: "two", icon: MapPin },
    { key: "three", icon: CalendarCheck },
  ] as const;

  return (
    <PageContainer className="space-y-10 py-8 lg:py-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-lg text-ink-muted">{t("text")}</p>
      </header>

      <NearYouMap clinics={clinics} google={google} />

      <section aria-labelledby="near-how-heading" className="space-y-4">
        <h2 id="near-how-heading" className="text-2xl font-semibold tracking-tight text-navy">
          {t("howTitle")}
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card"
            >
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-mint text-teal-strong">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="font-semibold text-navy">
                {index + 1}. {t(`steps.${key}.title`)}
              </h3>
              <p className="text-sm text-ink-muted">{t(`steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </PageContainer>
  );
}
