import { Building2, MapPin, Users } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CountryFlag } from "@/components/shared/country-flag";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { listClinics } from "@/features/clinics/clinic-repository";
import { ProviderBadges } from "@/features/doctors/components/provider-badges";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { countryCodes } from "@/lib/countries";
import { formatEuroCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type ClinicsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ country?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<ClinicsPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Clinics" });
  return { title: t("title"), description: t("text") };
}

export default async function ClinicsPage({ params, searchParams }: ClinicsPageProps) {
  const locale = await resolveLocale(params);
  const query = await searchParams;
  const rawCountry = Array.isArray(query.country) ? query.country[0] : query.country;
  const country = countryCodes.find((code) => code === rawCountry);
  const [t, countries, common, items] = await Promise.all([
    getTranslations("Clinics"),
    getTranslations("Countries"),
    getTranslations("Common"),
    listClinics(country),
  ]);

  return (
    <PageContainer className="space-y-8 py-8 lg:py-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-lg text-ink-muted">{t("text")}</p>
      </header>

      <nav aria-label={t("filterLabel")}>
        <ul className="flex flex-wrap gap-2">
          <li>
            <Link
              href="/clinics"
              aria-current={country ? undefined : "page"}
              className={cn(
                "press inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                country
                  ? "border-line bg-surface text-navy hover:bg-mint"
                  : "border-navy bg-brand text-white",
              )}
            >
              {t("all")}
            </Link>
          </li>
          {countryCodes.map((code) => (
            <li key={code}>
              <Link
                href={`/clinics?country=${code}`}
                aria-current={country === code ? "page" : undefined}
                className={cn(
                  "press inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                  country === code
                    ? "border-navy bg-brand text-white"
                    : "border-line bg-surface text-navy hover:bg-mint",
                )}
              >
                <CountryFlag code={code} />
                {countries(code)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="text-ink-muted" role="status">
        {t("count", { count: items.length })}
      </p>

      {items.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-6 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((clinic) => (
            <li key={clinic.slug}>
              <article className="hover-lift flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card">
                <header className="flex items-start gap-3">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-strong">
                    <Building2 aria-hidden="true" className="size-6" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-lg font-semibold text-navy">
                      <Link href={`/clinics/${clinic.slug}`} className="hover:underline">
                        {clinic.displayName}
                      </Link>
                    </h2>
                    <p className="flex items-center gap-2 text-sm text-ink-muted">
                      <CountryFlag code={clinic.countryCode} />
                      <MapPin aria-hidden="true" className="size-4 text-teal-strong" />
                      {clinic.cityName}
                    </p>
                  </div>
                </header>
                <div className="flex flex-wrap gap-2">
                  <ProviderBadges isVerified={clinic.isVerified} isDemo={clinic.isDemo} />
                  {clinic.isVerified ? null : <Badge>{common("notVerified")}</Badge>}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <Users aria-hidden="true" className="size-4" />
                    {t("doctors", { count: clinic.doctorCount })}
                  </span>
                  {clinic.fromPriceCents === null ? null : (
                    <span className="font-semibold text-navy">
                      {common("from", { price: formatEuroCents(clinic.fromPriceCents, locale) })}
                    </span>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
