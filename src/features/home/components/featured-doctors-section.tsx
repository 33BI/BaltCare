import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { DoctorCard } from "@/features/doctors/components/doctor-card";
import { searchDoctors } from "@/features/doctors/doctor-search-repository";
import { getFavoriteContext } from "@/features/patients/favorite-context";
import { parseSearchCriteria } from "@/features/search/search-criteria";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

const featuredCount = 4;

export async function FeaturedDoctorsSection({ locale }: { locale: Locale }) {
  const [result, home, common, favorites] = await Promise.all([
    searchDoctors(parseSearchCriteria({}), locale, featuredCount),
    getTranslations("Home"),
    getTranslations("Common"),
    getFavoriteContext(),
  ]);

  if (result.items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="featured-heading" className="py-16">
      <PageContainer className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h2 id="featured-heading" className="text-3xl font-semibold tracking-tight text-navy">
            {home("featuredHeading")}
          </h2>
          <Link href="/doctors" className="text-sm font-semibold text-teal-strong hover:underline">
            {home("featuredAll")}
          </Link>
        </div>
        {result.items.some((doctor) => doctor.isDemo) ? (
          <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
            {common("demoNotice")}
          </p>
        ) : null}
        <ul className="grid items-stretch gap-4 lg:grid-cols-2">
          {result.items.map((doctor) => (
            <li key={doctor.slug} className="h-full">
              <DoctorCard
                doctor={doctor}
                favorite={{
                  isSignedIn: favorites.isSignedIn,
                  isFavorite: favorites.favoriteSlugs.has(doctor.slug),
                  returnPath: "/",
                }}
              />
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}
