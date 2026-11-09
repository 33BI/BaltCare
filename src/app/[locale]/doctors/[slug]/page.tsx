import { ChevronRight, MapPin } from "lucide-react";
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
  const [profile, t, common, search, favorites, navigation] = await Promise.all([
    getDoctorProfile(slug, locale),
    getTranslations("Doctor"),
    getTranslations("Common"),
    getTranslations("Search"),
    getFavoriteContext(),
    getTranslations("Navigation"),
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
      <nav aria-label={t("breadcrumbLabel")} className="text-sm">
        <ol className="flex flex-wrap items-center gap-1.5 text-ink-muted">
          <li>
            <Link href="/" className="font-semibold text-teal-strong hover:underline">
              {navigation("home")}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li>
            <Link href="/doctors" className="font-semibold text-teal-strong hover:underline">
              {search("title")}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="font-semibold text-ink">
            {profile.displayName}
          </li>
        </ol>
      </nav>

      <header className="scroll-rise overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
        <div className="gradient-brand relative h-28 sm:h-36">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 200"
            className="absolute inset-0 size-full opacity-20"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle cx="330" cy="40" r="120" fill="none" stroke="#ddf5ee" strokeWidth="2" />
            <circle cx="330" cy="40" r="70" fill="none" stroke="#ddf5ee" strokeWidth="2" />
            <path
              d="M60 120h50l14-30 20 56 16-40 10 14h60"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute top-4 right-4">
            <FavoriteButton
              doctorSlug={profile.slug}
              doctorName={profile.displayName}
              isSignedIn={favorites.isSignedIn}
              isFavorite={favorites.favoriteSlugs.has(profile.slug)}
              returnPath={`/doctors/${profile.slug}`}
            />
          </div>
        </div>
        <div className="relative px-5 pb-6 sm:px-8">
          <DoctorAvatar
            name={profile.displayName}
            className="-mt-12 size-24 rounded-3xl text-3xl ring-4 sm:-mt-14 sm:size-28 sm:text-4xl"
          />
          <div className="mt-3 space-y-2">
            <h1 className="font-semibold tracking-tight text-navy">{profile.displayName}</h1>
            <p className="text-lg text-ink-muted">{profile.professionalTitle}</p>
            <div className="flex flex-wrap items-center gap-2">
              <ProviderBadges isVerified={profile.isVerified} isDemo={profile.isDemo} />
              {profile.isVerified ? null : <Badge>{common("notVerified")}</Badge>}
              {rating ? <RatingBadge rating={rating} /> : null}
            </div>
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            {profile.yearsOfExperience === null ? null : (
              <div className="rounded-2xl bg-sky p-4">
                <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  {t("quickExperience")}
                </dt>
                <dd className="mt-1 text-lg font-semibold text-navy">
                  {t("yearsValue", { count: profile.yearsOfExperience })}
                </dd>
              </div>
            )}
            <div className="rounded-2xl bg-sky p-4">
              <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                {t("languages")}
              </dt>
              <dd className="mt-1 text-lg font-semibold text-navy">
                {profile.languages.map((language) => common(`languages.${language}`)).join(", ")}
              </dd>
            </div>
            <div className="rounded-2xl bg-sky p-4">
              <dt className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                {t("quickLocation")}
              </dt>
              <dd className="mt-1 text-lg font-semibold text-navy">
                {profile.clinics.map((clinic) => clinic.cityName).join(", ")}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {profile.isDemo ? (
        <p className="rounded-control bg-amber-50 p-3 text-sm text-amber-900">
          {common("demoNotice")}
        </p>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="min-w-0 space-y-8">
          <section
            aria-labelledby="about-heading"
            className="space-y-3 rounded-card border border-line bg-surface p-6 shadow-card"
          >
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
                className="hover-lift rounded-card border border-line bg-surface p-5 shadow-card"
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

          <section
            aria-labelledby="reviews-heading"
            className="space-y-3 rounded-card border border-line bg-surface p-6 shadow-card"
          >
            <h2 id="reviews-heading" className="text-xl font-semibold text-navy">
              {t("reviews")}
            </h2>
            <ReviewList reviews={reviews} />
          </section>
        </div>

        <aside
          aria-labelledby="appointments-heading"
          className="min-w-0 space-y-4 rounded-card border border-t-4 border-line border-t-teal bg-surface p-5 shadow-[0_18px_44px_rgb(7_59_86/0.12)] lg:sticky lg:top-24"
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
