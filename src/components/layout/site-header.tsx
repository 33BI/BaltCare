import { cookies } from "next/headers";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { NavMenu } from "@/components/ui/nav-menu";
import { LanguageSwitcher } from "@/features/localization/components/language-switcher";
import { Link } from "@/i18n/navigation";
import { AuthNav } from "./auth-nav";
import { AppearanceMenu } from "./appearance-menu";
import { Logo } from "./logo";
import { PageContainer } from "../shared/page-container";

export async function SiteHeader() {
  const [navigation, accessibility, countries, footer, help] = await Promise.all([
    getTranslations("Navigation"),
    getTranslations("Accessibility"),
    getTranslations("Countries"),
    getTranslations("Footer"),
    getTranslations("Help"),
  ]);

  const jar = await cookies();
  const themeValue = jar.get("theme")?.value;
  const appearance = await getTranslations("Appearance");

  const doctorsMenu = [
    { href: "/doctors", label: navigation("menu.allDoctors") },
    { href: "/specialties", label: navigation("specialties") },
    { href: "/near-you", label: navigation("nearYou") },
    { href: "/doctors?sort=availability", label: navigation("menu.soonest") },
  ];
  const clinicsMenu = [
    { href: "/clinics", label: footer("clinicDirectory") },
    { href: "/clinics?country=LV", label: countries("LV") },
    { href: "/clinics?country=LT", label: countries("LT") },
    { href: "/clinics?country=EE", label: countries("EE") },
  ];
  const professionalsMenu = [
    {
      href: "/for-professionals",
      label: navigation("menu.join"),
      description: navigation("menu.joinText"),
    },
    {
      href: "/clinics",
      label: navigation("menu.directory"),
      description: navigation("menu.directoryText"),
    },
    { href: "/login", label: navigation("menu.login"), description: navigation("menu.loginText") },
  ];
  const helpMenu = [
    { href: "/faq", label: navigation("menu.help"), description: navigation("menu.helpText") },
    { href: "/#how-heading", label: navigation("howItWorks") },
    { href: "/#why-heading", label: navigation("why") },
    { href: "/contact", label: navigation("contact"), description: help("allHelp") },
  ];

  return (
    <header className="surface-glass z-40 border-b border-line shadow-[0_1px_0_rgb(16_45_61/0.04)] lg:sticky lg:top-0">
      <PageContainer className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2 lg:grid-cols-[auto_1fr_auto_auto] lg:gap-x-6 lg:py-3">
        <div className="min-w-0 lg:order-1">
          <Logo />
        </div>
        <div className="flex items-center justify-end lg:order-3">
          <Suspense fallback={null}>
            <AuthNav />
          </Suspense>
        </div>
        <nav
          aria-label={accessibility("mainNavigation")}
          className="no-scrollbar -mx-1 min-w-0 overflow-x-auto [mask-image:linear-gradient(to_right,black_82%,transparent)] px-1 lg:order-2 lg:mx-0 lg:overflow-x-auto lg:[mask-image:none] lg:px-0 lg:pr-8"
        >
          <ul className="flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-navy lg:justify-start">
            <li className="shrink-0">
              <NavMenu label={navigation("menu.doctors")} items={doctorsMenu} />
            </li>
            <li className="shrink-0 lg:hidden xl:block">
              <NavMenu label={navigation("clinics")} items={clinicsMenu} />
            </li>
            <li className="shrink-0 lg:hidden xl:block">
              <NavMenu label={navigation("menu.professionals")} items={professionalsMenu} />
            </li>
            <li className="shrink-0 lg:hidden xl:block">
              <NavMenu label={help("button")} items={helpMenu} />
            </li>
            <li className="shrink-0">
              <Link
                href="/contact"
                className="press inline-flex min-h-11 items-center rounded-control px-3 transition-colors hover:bg-mint"
              >
                {navigation("contact")}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="flex items-center justify-end gap-2 lg:order-4">
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
          <AppearanceMenu
            initialTheme={themeValue === "light" || themeValue === "dark" ? themeValue : "system"}
            initialHigh={jar.get("contrast")?.value === "high"}
            labels={{
              button: appearance("button"),
              theme: appearance("theme"),
              light: appearance("light"),
              dark: appearance("dark"),
              system: appearance("system"),
              contrast: appearance("contrast"),
            }}
          />
        </div>
      </PageContainer>
    </header>
  );
}
