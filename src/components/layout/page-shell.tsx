import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ScrollTopButton } from "./scroll-top-button";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export async function PageShell({ children }: { children: ReactNode }) {
  const [t, footer] = await Promise.all([
    getTranslations("Accessibility"),
    getTranslations("Footer"),
  ]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only rounded-control bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        {t("skipToContent")}
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <ScrollTopButton label={footer("backToTop")} />
    </>
  );
}
