import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { RatingSummary } from "../review-repository";

export async function RatingBadge({ rating }: { rating: RatingSummary }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Reviews")]);
  const average = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating.average);

  return (
    <p
      role="img"
      className="flex items-center gap-1 text-sm font-semibold text-ink"
      aria-label={t("ratingLabel", { average, count: rating.count })}
    >
      <Star aria-hidden="true" className="size-4 fill-amber-400 text-amber-500" />
      <span aria-hidden="true">
        {average} · {t("count", { count: rating.count })}
      </span>
    </p>
  );
}
