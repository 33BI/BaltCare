import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { toQueryString, type SearchCriteria } from "../search-criteria";

type SearchPaginationProps = {
  criteria: SearchCriteria;
  totalPages: number;
};

function pageHref(criteria: SearchCriteria, page: number): string {
  const query = toQueryString({ ...criteria, page });
  return query === "" ? "/doctors" : `/doctors?${query}`;
}

export async function SearchPagination({ criteria, totalPages }: SearchPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }
  const t = await getTranslations("Search");

  return (
    <nav aria-label={t("paginationLabel")} className="flex items-center justify-between gap-3 pt-2">
      {criteria.page > 1 ? (
        <Button asChild variant="secondary">
          <Link href={pageHref(criteria, criteria.page - 1)} rel="prev">
            {t("previous")}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <p className="text-sm text-ink-muted">
        {t("pageOf", { page: criteria.page, total: totalPages })}
      </p>
      {criteria.page < totalPages ? (
        <Button asChild variant="secondary">
          <Link href={pageHref(criteria, criteria.page + 1)} rel="next">
            {t("next")}
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
