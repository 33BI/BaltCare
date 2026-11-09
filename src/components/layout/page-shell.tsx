import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { HelpWidget } from "./help-widget";
import { MobileTabBar } from "./mobile-tab-bar";
import { ScrollTopButton } from "./scroll-top-button";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export async function PageShell({ children }: { children: ReactNode }) {
  const [t, footer, navigation] = await Promise.all([
    getTranslations("Accessibility"),
    getTranslations("Footer"),
    getTranslations("Navigation"),
  ]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only rounded-control bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        {t("skipToContent")}
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      <SiteFooter />
      <HelpWidget />
      <ScrollTopButton label={footer("backToTop")} />
      <MobileTabBar
        label={navigation("tabs")}
        labels={{
          home: navigation("tabHome"),
          search: navigation("tabSearch"),
          bookings: navigation("tabBookings"),
          profile: navigation("tabProfile"),
        }}
      />
    </>
  );
}
