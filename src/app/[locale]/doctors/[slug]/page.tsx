import { MapPin } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { DoctorAvatar } from "@/features/doctors/components/doctor-avatar";
import { ProviderBadges } from "@/features/doctors/components/provider-badges";
import { ServiceList } from "@/features/doctors/components/service-list";
import { getDoctorProfile } from "@/features/doctors/doctor-profile-repository";
import { getFavoriteContext } from "@/features/patients/favorite-context";
import { FavoriteButton } from "@/features/patients/components/favorite-button";
import { BookingPanel } from "@/features/booking/components/booking-panel";
import { first, parseDateParam, parseUuid } from "@/features/booking/params";
import { InsurerNotice } from "@/features/insurance/components/insurer-notice";
import { RatingBadge } from "@/features/reviews/components/rating-summary";
import { ReviewList } from "@/features/reviews/components/review-list";
import { getRatingSummaries, listApprovedReviews } from "@/features/reviews/review-repository";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type DoctorPageProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: DoctorPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const profile = await getDoctorProfile(slug, locale);
  if (!profile) {
    return {};
  }

  return {
    title: `${profile.displayName} — ${profile.professionalTitle}`,
    description: profile.biography,
    alternates: { canonical: `/${locale}/doctors/${slug}` },
    robots: { index: !profile.isDemo, follow: !profile.isDemo },
  };
}

export default async function DoctorPage({ params, searchParams }: DoctorPageProps) {
  const locale = await resolveLocale(params);
  const query = await searchParams;
  const { slug } = await params;
  const [profile, t, common, search, favorites] = await Promise.all([
    getDoctorProfile(slug, locale),
    getTranslations("Doctor"),
    getTranslations("Common"),
    getTranslations("Search"),
    getFavoriteContext(),
  ]);
  if (!profile) {
    notFound();
  }
  const [reviews, ratings] = await Promise.all([
    listApprovedReviews(profile.id),
    getRatingSummaries([profile.id]),
  ]);
  const rating = ratings.get(profile.id) ?? null;

  return (
    <PageContainer className="space-y-8 py-8 lg:py-12">
      <nav aria-label={t("breadcrumbLabel")} className="text-sm text-ink-muted">
        <Link href="/doctors" className="hover:underline">
          {search("title")}
        </Link>
      </nav>

      <header className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center">
        <DoctorAvatar name={profile.displayName} className="size-24 text-3xl" />
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-navy">{profile.displayName}</h1>
          <p className="text-ink-muted">{profile.professionalTitle}</p>
          <div className="flex flex-wrap gap-2">
            <ProviderBadges isVerified={profile.isVerified} isDemo={profile.isDemo} />
            {profile.isVerified ? null : <Badge>{common("notVerified")}</Badge>}
          </div>
          {profile.yearsOfExperience === null ? null : (
            <p className="text-sm text-ink-muted">
              {common("experience", { count: profile.yearsOfExperience })}
            </p>
          )}
        </div>
        <div className="sm:ml-auto">
          <FavoriteButton
            doctorSlug={profile.slug}
            doctorName={profile.displayName}
            isSignedIn={favorites.isSignedIn}
            isFavorite={favorites.favoriteSlugs.has(profile.slug)}
            returnPath={`/doctors/${profile.slug}`}
          />
        </div>
      </header>

      {profile.isDemo ? (
        <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
          {common("demoNotice")}
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="about-heading" className="space-y-3">
            <h2 id="about-heading" className="text-xl font-semibold text-navy">
              {t("about")}
            </h2>
            <p className="text-ink">{profile.biography}</p>
            <h3 className="pt-2 text-sm font-semibold text-ink">{t("specialties")}</h3>
            <ul className="flex flex-wrap gap-2">
              {profile.specialties.map((specialty) => (
                <li key={specialty.slug}>
                  <Link href={`/doctors?specialty=${specialty.slug}`}>
                    <Badge tone="mint">{specialty.name}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="pt-2 text-sm font-semibold text-ink">{t("languages")}</h3>
            <ul className="flex flex-wrap gap-2">
              {profile.languages.map((language) => (
                <li key={language}>
                  <Badge>{common(`languages.${language}`)}</Badge>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="clinics-heading" className="space-y-4">
            <h2 id="clinics-heading" className="text-xl font-semibold text-navy">
              {t("clinics")}
            </h2>
            {profile.clinics.map((clinic) => (
              <article
                key={clinic.slug}
                className="rounded-card border border-line bg-surface p-5 shadow-card"
              >
                <h3 className="text-lg font-semibold text-navy">
                  <Link href={`/clinics/${clinic.slug}`} className="hover:underline">
                    {clinic.displayName}
                  </Link>
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                  <MapPin aria-hidden="true" className="size-4 text-teal-strong" />
                  {clinic.address}
                </p>
                <ServiceList services={clinic.services} />
                <div className="pt-3">
                  <InsurerNotice names={clinic.insurers} />
                </div>
              </article>
            ))}
          </section>

          <section aria-labelledby="reviews-heading" className="space-y-3">
            <h2 id="reviews-heading" className="text-xl font-semibold text-navy">
              {t("reviews")}
            </h2>
            {rating ? <RatingBadge rating={rating} /> : null}
            <ReviewList reviews={reviews} />
          </section>
        </div>

        <aside
          aria-labelledby="appointments-heading"
          className="min-w-0 space-y-4 rounded-card border border-line bg-surface p-5 shadow-card lg:sticky lg:top-4"
        >
          <h2 id="appointments-heading" className="text-xl font-semibold text-navy">
            {t("appointments")}
          </h2>
          <BookingPanel
            doctorSlug={profile.slug}
            clinics={profile.clinics}
            serviceId={parseUuid(first(query["service"])) ?? undefined}
            date={parseDateParam(first(query["date"]))}
          />
        </aside>
      </div>
    </PageContainer>
  );
}
