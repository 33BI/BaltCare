import { MapPin } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { CountryFlag } from "@/components/shared/country-flag";
import { WaveBands } from "@/components/layout/wallpaper";
import { Button } from "@/components/ui/button";
import { HomeSearchForm } from "@/features/search/components/home-search-form";
import { Link } from "@/i18n/navigation";
import { countryCodes } from "@/lib/countries";
import { HeroIllustration } from "./hero-illustration";

export async function HeroSection() {
  const [home, countries, navigation] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Countries"),
    getTranslations("Navigation"),
  ]);

  return (
    <section className="relative overflow-hidden border-b border-line bg-transparent">
      <div
        aria-hidden="true"
        className="hero-waves pointer-events-none absolute inset-0 overflow-hidden"
      >
        <WaveBands />
      </div>
      <PageContainer className="relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="space-y-8">
          <div className="anim-rise max-w-2xl space-y-4">
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-navy sm:text-5xl lg:text-[3.4rem]">
              {home("title")
                .split(" ")
                .map((word, index, words) => (
                  <span key={`${word}-${index}`}>
                    <span
                      className="word-rise"
                      style={{ "--delay": `${index * 90}ms` } as React.CSSProperties}
                    >
                      {word}
                    </span>
                    {index < words.length - 1 ? " " : null}
                  </span>
                ))}
            </h1>
            <p className="max-w-xl text-lg text-ink-muted">{home("text")}</p>
          </div>
          <div
            className="anim-rise max-w-2xl space-y-4"
            style={{ "--delay": "100ms" } as React.CSSProperties}
          >
            <HomeSearchForm />
            <h2 className="sr-only">{home("countriesHeading")}</h2>
            <ul className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
              {countryCodes.map((code) => (
                <li key={code}>
                  <Link
                    href={`/doctors?country=${code}`}
                    className="press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-2 text-[13px] font-semibold text-navy shadow-sm transition-colors hover:border-navy/30 hover:bg-sky sm:w-auto sm:px-4 sm:text-sm"
                  >
                    <CountryFlag code={code} />
                    {countries(code)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div
            className="anim-rise flex flex-wrap items-center gap-3"
            style={{ "--delay": "180ms" } as React.CSSProperties}
          >
            <Button asChild>
              <Link href="/doctors">{home("findDoctor")}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/near-you">
                <MapPin aria-hidden="true" className="size-4" />
                {navigation("nearYou")}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <a href="#clinics">{home("forClinics")}</a>
            </Button>
          </div>
        </div>
        <div
          className="anim-rise hidden lg:block"
          style={{ "--delay": "150ms" } as React.CSSProperties}
        >
          <HeroIllustration className="art mx-auto w-full max-w-md" />
        </div>
      </PageContainer>
    </section>
  );
}
