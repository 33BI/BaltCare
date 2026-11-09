import { Search } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";

export async function HomeSearchForm() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Home")]);

  return (
    <form
      action={`/${locale}/doctors`}
      method="get"
      role="search"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-3 shadow-card sm:flex-row"
    >
      <label htmlFor="home-search" className="sr-only">
        {t("searchLabel")}
      </label>
      <div className="relative flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-ink-muted"
        />
        <input
          id="home-search"
          name="q"
          type="search"
          maxLength={80}
          autoComplete="off"
          placeholder={t("searchPlaceholder")}
          className="min-h-12 w-full rounded-control border border-line bg-surface pr-3 pl-10 text-base text-ink placeholder:text-ink-muted"
        />
      </div>
      <Button type="submit" className="min-h-12">
        {t("findDoctor")}
      </Button>
    </form>
  );
}
