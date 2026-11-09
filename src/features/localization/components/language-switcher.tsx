import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export async function LanguageSwitcher() {
  const [activeLocale, t] = await Promise.all([getLocale(), getTranslations("LanguageSwitcher")]);

  return (
    <nav aria-label={t("label")}>
      <ul className="flex items-center gap-1 rounded-full bg-mint p-1">
        {locales.map((locale) => {
          const isActive = locale === activeLocale;
          return (
            <li key={locale}>
              <Link
                href="/"
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-current={isActive ? "true" : undefined}
                aria-label={t("switchTo", { language: t(`names.${locale}`) })}
                className={cn(
                  "inline-flex min-h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-semibold uppercase transition-colors",
                  isActive ? "bg-navy text-white" : "text-navy hover:bg-white",
                )}
              >
                {locale}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
