import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/features/localization/components/language-switcher";
import { Link } from "@/i18n/navigation";
import { AuthNav } from "./auth-nav";
import { Logo } from "./logo";
import { PageContainer } from "../shared/page-container";

export async function SiteHeader() {
  const [navigation, accessibility] = await Promise.all([
    getTranslations("Navigation"),
    getTranslations("Accessibility"),
  ]);

  return (
    <header className="border-b border-line bg-surface">
      <PageContainer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <Logo />
        <nav
          aria-label={accessibility("mainNavigation")}
          className="order-last w-full sm:order-none sm:w-auto"
        >
          <ul className="flex items-center gap-1 text-sm font-semibold text-navy">
            <li>
              <Link
                href="/doctors"
                className="inline-flex min-h-11 items-center rounded-control px-3 hover:bg-mint"
              >
                {navigation("doctors")}
              </Link>
            </li>
            <li>
              <Link
                href="/specialties"
                className="inline-flex min-h-11 items-center rounded-control px-3 hover:bg-mint"
              >
                {navigation("specialties")}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <Suspense fallback={null}>
            <AuthNav />
          </Suspense>
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
        </div>
      </PageContainer>
    </header>
  );
}
