import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { PublicReview } from "../review-repository";

export async function ReviewList({ reviews }: { reviews: PublicReview[] }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Reviews")]);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  if (reviews.length === 0) {
    return <p className="text-ink-muted">{t("none")}</p>;
  }

  return (
    <ul className="space-y-3">
      {reviews.map((review) => (
        <li key={review.id}>
          <article className="space-y-1 rounded-card border border-line bg-surface p-4 shadow-card">
            <p
              role="img"
              className="flex items-center gap-1 font-semibold text-ink"
              aria-label={t("starsLabel", { rating: review.rating })}
            >
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  aria-hidden="true"
                  className={
                    index < review.rating
                      ? "size-4 fill-amber-400 text-amber-500"
                      : "size-4 text-line"
                  }
                />
              ))}
            </p>
            {review.reviewText === "" ? null : <p className="text-ink">{review.reviewText}</p>}
            <p className="text-sm text-ink-muted">
              {review.authorName} · {date.format(review.createdAt)}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
