import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { requirePlatformAdmin } from "@/features/admin/access";
import { moderateReviewAction } from "@/features/admin/actions";
import { ScopeTabs } from "@/features/admin/components/scope-tabs";
import { listReviewsForModeration } from "@/features/admin/reviews-service";
import { first } from "@/features/booking/params";
import { resolveLocale } from "@/i18n/locale";

type ReviewsProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const scopes = ["pending", "approved", "rejected"] as const;

export async function generateMetadata({
  params,
}: Pick<ReviewsProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("reviews"), robots: { index: false } };
}

export default async function AdminReviewsPage({ params, searchParams }: ReviewsProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const requested = first((await searchParams)["scope"]);
  const scope = scopes.find((candidate) => candidate === requested) ?? "pending";
  const [t, intlLocale, reviews] = await Promise.all([
    getTranslations("Admin.reviews"),
    getLocale(),
    listReviewsForModeration(scope),
  ]);
  const date = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium" });

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <ScopeTabs
        label={t("scopeLabel")}
        basePath="/admin/reviews"
        parameter="scope"
        current={scope}
        scopes={scopes.map((value) => ({ value, label: t(`scopes.${value}`) }))}
      />
      {reviews.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id}>
              <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                <p className="font-semibold text-navy">{t("rating", { rating: review.rating })}</p>
                <p className="text-ink">{review.reviewText}</p>
                <p className="text-sm text-ink-muted">
                  {t("doctor")}: {review.doctorName} · {t("author")}: {review.authorName} ·{" "}
                  {date.format(review.createdAt)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {review.status !== "approved" ? (
                    <ActionForm
                      action={moderateReviewAction}
                      hidden={{ id: review.id, status: "approved" }}
                      className="space-y-2"
                    >
                      <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
                        {t("approve")}
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                  {review.status !== "rejected" ? (
                    <ActionForm
                      action={moderateReviewAction}
                      hidden={{ id: review.id, status: "rejected" }}
                      className="space-y-2"
                    >
                      <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
                        {t("reject")}
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
