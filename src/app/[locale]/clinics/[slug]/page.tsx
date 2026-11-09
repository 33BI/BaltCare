import { Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { ProviderBadges } from "@/features/doctors/components/provider-badges";
import { ServiceList } from "@/features/doctors/components/service-list";
import { getClinicProfile } from "@/features/clinics/clinic-repository";
import { ClinicMap } from "@/features/map/components/clinic-map";
import { InsurerNotice } from "@/features/insurance/components/insurer-notice";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type ClinicPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

function mapUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
}

export async function generateMetadata({ params }: ClinicPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const clinic = await getClinicProfile(slug);
  if (!clinic) {
    return {};
  }

  return {
    title: clinic.displayName,
    description: `${clinic.displayName}, ${clinic.address}`,
    alternates: { canonical: `/${locale}/clinics/${slug}` },
    robots: { index: !clinic.isDemo, follow: !clinic.isDemo },
  };
}

export default async function ClinicPage({ params }: ClinicPageProps) {
  await resolveLocale(params);
  const { slug } = await params;
  const [clinic, t, common, countries] = await Promise.all([
    getClinicProfile(slug),
    getTranslations("Clinic"),
    getTranslations("Common"),
    getTranslations("Countries"),
  ]);
  if (!clinic) {
    notFound();
  }

  return (
    <PageContainer className="space-y-8 py-8 lg:py-12">
      <header className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
        <h1 className="text-3xl font-semibold text-navy">{clinic.displayName}</h1>
        <p className="flex items-center gap-1.5 text-ink-muted">
          <MapPin aria-hidden="true" className="size-4 text-teal-strong" />
          {clinic.address}, {countries(clinic.countryCode)}
        </p>
        <div className="flex flex-wrap gap-2">
          <ProviderBadges isVerified={clinic.isVerified} isDemo={clinic.isDemo} />
          {clinic.isVerified ? null : <Badge>{common("notVerified")}</Badge>}
        </div>
      </header>

      {clinic.isDemo ? (
        <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
          {common("demoNotice")}
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <section aria-labelledby="doctors-heading" className="space-y-4">
          <h2 id="doctors-heading" className="text-xl font-semibold text-navy">
            {t("doctors")}
          </h2>
          {clinic.doctors.length === 0 ? (
            <p className="text-ink-muted">{t("noDoctors")}</p>
          ) : (
            clinic.doctors.map((doctor) => (
              <article
                key={doctor.slug}
                className="rounded-card border border-line bg-surface p-5 shadow-card"
              >
                <h3 className="text-lg font-semibold text-navy">
                  <Link href={`/doctors/${doctor.slug}`} className="hover:underline">
                    {doctor.displayName}
                  </Link>
                </h3>
                <p className="text-sm text-ink-muted">{doctor.professionalTitle}</p>
                <ServiceList services={doctor.services} />
              </article>
            ))
          )}
          <p className="text-sm text-ink-muted">{t("bookingHint")}</p>
        </section>

        <aside
          aria-labelledby="contact-heading"
          className="space-y-4 rounded-card border border-line bg-surface p-5 shadow-card"
        >
          <h2 id="contact-heading" className="text-xl font-semibold text-navy">
            {t("contact")}
          </h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-semibold text-ink">{t("address")}</dt>
              <dd className="text-ink-muted">
                {clinic.address}, {clinic.cityName}
              </dd>
            </div>
            {clinic.contactPhone ? (
              <div>
                <dt className="font-semibold text-ink">{t("phone")}</dt>
                <dd>
                  <a
                    href={`tel:${clinic.contactPhone.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-1.5 text-teal-strong hover:underline"
                  >
                    <Phone aria-hidden="true" className="size-4" />
                    {clinic.contactPhone}
                  </a>
                </dd>
              </div>
            ) : null}
            {clinic.contactEmail ? (
              <div>
                <dt className="font-semibold text-ink">{t("email")}</dt>
                <dd>
                  <a
                    href={`mailto:${clinic.contactEmail}`}
                    className="inline-flex items-center gap-1.5 text-teal-strong hover:underline"
                  >
                    <Mail aria-hidden="true" className="size-4" />
                    {clinic.contactEmail}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
          <InsurerNotice names={clinic.insurers} />
          <h3 className="text-sm font-semibold text-ink">{t("location")}</h3>
          <ClinicMap
            slug={clinic.slug}
            name={clinic.displayName}
            latitude={clinic.latitude}
            longitude={clinic.longitude}
          />
          <a
            href={mapUrl(clinic.latitude, clinic.longitude)}
            rel="noopener noreferrer"
            target="_blank"
            className="inline-flex min-h-11 items-center gap-1.5 text-teal-strong hover:underline"
          >
            <MapPin aria-hidden="true" className="size-4" />
            {t("openMap")}
          </a>
        </aside>
      </div>
    </PageContainer>
  );
}
