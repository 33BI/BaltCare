"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { cn } from "@/lib/utils";

function displayCode(locale: string): string {
  return locale === "et" ? "EE" : locale.toUpperCase();
}

export function LanguageSwitcher() {
  const activeLocale = useLocale();
  const t = useTranslations("LanguageSwitcher");
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const href = query === "" ? pathname : `${pathname}?${query}`;

  return (
    <nav aria-label={t("label")}>
      <ul className="flex items-center gap-1 rounded-full bg-mint p-1">
        {locales.map((locale) => {
          const isActive = locale === activeLocale;
          return (
            <li key={locale}>
              <Link
                href={href}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-current={isActive ? "true" : undefined}
                aria-label={`${displayCode(locale)}: ${t("switchTo", { language: t(`names.${locale}`) })}`}
                className={cn(
                  "inline-flex min-h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-semibold uppercase transition-colors",
                  isActive ? "bg-brand text-white" : "text-navy hover:bg-surface",
                )}
              >
                {displayCode(locale)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
