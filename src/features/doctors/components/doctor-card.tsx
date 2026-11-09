import { MapPin } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatShortDateTime } from "@/features/booking/format";
import { bookingPolicy } from "@/features/booking/policy";
import { RatingBadge } from "@/features/reviews/components/rating-summary";
import { FavoriteButton } from "@/features/patients/components/favorite-button";
import { Link } from "@/i18n/navigation";
import { formatEuroCents } from "@/lib/money";
import { DoctorAvatar } from "./doctor-avatar";
import { ProviderBadges } from "./provider-badges";
import type { DoctorSummary } from "../types";

export type FavoriteState = {
  isSignedIn: boolean;
  isFavorite: boolean;
  returnPath: string;
};

type DoctorCardProps = {
  doctor: DoctorSummary;
  favorite: FavoriteState;
};

export async function DoctorCard({ doctor, favorite }: DoctorCardProps) {
  const [locale, common, search] = await Promise.all([
    getLocale(),
    getTranslations("Common"),
    getTranslations("Search"),
  ]);

  return (
    <article className="hover-lift flex h-full flex-col gap-4 rounded-card border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-start sm:p-5">
      <DoctorAvatar name={doctor.displayName} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold text-navy">
            <Link href={`/doctors/${doctor.slug}`} className="hover:underline">
              {doctor.displayName}
            </Link>
          </h3>
          <ProviderBadges isVerified={doctor.isVerified} isDemo={doctor.isDemo} />
        </div>
        <p className="text-sm text-ink-muted">
          {doctor.specialtyNames.length > 0
            ? doctor.specialtyNames.join(", ")
            : doctor.professionalTitle}
        </p>
        {doctor.clinic ? (
          <p className="flex items-center gap-1.5 text-sm text-ink">
            <MapPin aria-hidden="true" className="size-4 shrink-0 text-teal-strong" />
            <span>
              {doctor.clinic.displayName}, {doctor.clinic.cityName}
            </span>
          </p>
        ) : null}
        {doctor.rating ? <RatingBadge rating={doctor.rating} /> : null}
        <ul className="flex flex-wrap gap-1.5">
          {doctor.consultationTypes.map((type) => (
            <li key={type}>
              <Badge tone="mint">{common(`consultationType.${type}`)}</Badge>
            </li>
          ))}
          {doctor.languages.map((language) => (
            <li key={language}>
              <Badge>{common(`languages.${language}`)}</Badge>
            </li>
          ))}
        </ul>
        {doctor.nextAvailable ? (
          <p className="text-sm font-semibold text-success">
            {search("nextAvailable", {
              when: formatShortDateTime(
                doctor.nextAvailable.startsAt,
                locale,
                doctor.nextAvailable.timeZone,
              ),
            })}
          </p>
        ) : (
          <p className="text-sm text-ink-muted">
            {search("noAvailability", { days: bookingPolicy.nextAvailabilityDays })}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 sm:min-w-40 sm:flex-col sm:items-end sm:self-stretch">
        <FavoriteButton
          doctorSlug={doctor.slug}
          doctorName={doctor.displayName}
          isSignedIn={favorite.isSignedIn}
          isFavorite={favorite.isFavorite}
          returnPath={favorite.returnPath}
        />
        <div className="flex items-center gap-3 sm:mt-auto sm:flex-col sm:items-end">
          <p className="text-xl font-semibold whitespace-nowrap text-navy">
            {common("from", { price: formatEuroCents(doctor.fromPriceCents, locale) })}
          </p>
          <Button asChild variant="secondary">
            <Link href={`/doctors/${doctor.slug}`}>{search("viewProfile")}</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
