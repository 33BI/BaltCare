import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { DoctorCard } from "@/features/doctors/components/doctor-card";
import { ResultsMap } from "@/features/map/components/results-map";
import { SearchFilters } from "@/features/search/components/search-filters";
import { SearchPagination } from "@/features/search/components/search-pagination";
import {
  hasActiveFilters,
  parseSearchCriteria,
  searchPageSize,
  toQueryString,
  type RawSearchParams,
} from "@/features/search/search-criteria";
import { getFavoriteContext } from "@/features/patients/favorite-context";
import { listCities, listSpecialties } from "@/features/specialties/specialty-repository";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type DoctorsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({
  params,
}: Pick<DoctorsPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    title: t("doctorsTitle"),
    description: t("doctorsDescription"),
    alternates: { canonical: `/${locale}/doctors` },
  };
}

export default async function DoctorsPage({ params, searchParams }: DoctorsPageProps) {
  const criteria = parseSearchCriteria(await searchParams);
  const locale = await resolveLocale(params);

  const [result, specialties, cities, t, common, favorites] = await Promise.all([
    searchDoctors(criteria, locale, searchPageSize),
    listSpecialties(locale),
    listCities(),
    getTranslations("Search"),
    getTranslations("Common"),
    getFavoriteContext(),
  ]);

  if (result.items.length === 0 && criteria.page > 1) {
    redirect({ href: `/doctors?${toQueryString({ ...criteria, page: 1 })}`, locale });
  }

  const totalPages = Math.ceil(result.total / searchPageSize);
  const query = toQueryString(criteria);
  const returnPath = query === "" ? "/doctors" : `/doctors?${query}`;
  const showsDemoProfiles = result.items.some((doctor) => doctor.isDemo);

  return (
    <PageContainer className="py-8 lg:py-12">
      <h1 className="font-semibold text-navy">{t("title")}</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
        <aside
          aria-labelledby="filters-heading"
          className="rounded-card border border-line bg-surface shadow-card lg:sticky lg:top-4"
        >
          <input
            id="filters-toggle"
            type="checkbox"
            className="peer sr-only lg:hidden"
            aria-label={t("filtersHeading")}
            defaultChecked={hasActiveFilters(criteria)}
          />
          <label
            htmlFor="filters-toggle"
            className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-card px-4 text-lg font-semibold text-navy peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal lg:hidden"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal aria-hidden="true" className="size-5 text-teal-strong" />
              {t("filtersHeading")}
            </span>
            <ChevronDown aria-hidden="true" className="size-5 text-teal-strong" />
          </label>
          <div className="hidden border-t border-line p-4 peer-checked:block lg:block lg:border-t-0">
            <h2
              id="filters-heading"
              className="mb-4 hidden text-lg font-semibold text-navy lg:block"
            >
              {t("filtersHeading")}
            </h2>
            <SearchFilters criteria={criteria} specialties={specialties} cities={cities} />
          </div>
        </aside>
        <section aria-labelledby="results-heading" className="space-y-4">
          <h2 id="results-heading" className="text-lg font-semibold text-ink">
            {t("results", { count: result.total })}
          </h2>
          {showsDemoProfiles ? (
            <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
              {common("demoNotice")}
            </p>
          ) : null}
          <ResultsMap doctors={result.items} />
          {result.items.length === 0 ? (
            <div className="space-y-3 rounded-card border border-line bg-surface p-6 shadow-card">
              <h3 className="text-lg font-semibold text-navy">{t("emptyTitle")}</h3>
              <p className="text-ink-muted">{t("emptyText")}</p>
              {hasActiveFilters(criteria) ? (
                <Button asChild variant="secondary">
                  <Link href="/doctors">{t("clear")}</Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <ul className="space-y-4">
              {result.items.map((doctor) => (
                <li key={doctor.slug}>
                  <DoctorCard
                    doctor={doctor}
                    favorite={{
                      isSignedIn: favorites.isSignedIn,
                      isFavorite: favorites.favoriteSlugs.has(doctor.slug),
                      returnPath: returnPath,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          <SearchPagination criteria={criteria} totalPages={totalPages} />
        </section>
      </div>
    </PageContainer>
  );
}
