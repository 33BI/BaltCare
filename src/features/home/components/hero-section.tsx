import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { HomeSearchForm } from "@/features/search/components/home-search-form";
import { Link } from "@/i18n/navigation";
import { countryCodes } from "@/lib/countries";
import { HeroIllustration } from "./hero-illustration";

export async function HeroSection() {
  const [home, countries] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Countries"),
  ]);

  return (
    <section className="relative overflow-hidden bg-linear-to-b from-mint/70 via-sky to-sky">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="anim-drift absolute -top-24 -left-24 size-96 rounded-full bg-[radial-gradient(circle,rgb(0_143_134/0.24),transparent_68%)]"
          style={{ "--delay": "0ms" } as React.CSSProperties}
        />
        <div
          className="anim-drift absolute top-1/3 -right-24 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(7_59_86/0.16),transparent_68%)]"
          style={{ "--delay": "3000ms" } as React.CSSProperties}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(7_59_86/0.07)_1px,transparent_0)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] bg-[length:26px_26px]" />
      </div>
      <PageContainer className="relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div className="space-y-8">
          <div className="anim-rise max-w-3xl space-y-4">
            <h1 className="text-4xl leading-tight font-semibold tracking-tight text-navy sm:text-5xl lg:text-6xl">
              {home("title")}
            </h1>
            <p className="text-lg text-ink-muted sm:text-xl">{home("text")}</p>
          </div>
          <div
            className="anim-rise max-w-3xl space-y-4"
            style={{ "--delay": "120ms" } as React.CSSProperties}
          >
            <HomeSearchForm />
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/doctors">{home("findDoctor")}</Link>
              </Button>
              <Button asChild variant="secondary">
                <a href="#clinics">{home("forClinics")}</a>
              </Button>
            </div>
          </div>
          <div
            className="anim-rise space-y-3"
            style={{ "--delay": "240ms" } as React.CSSProperties}
          >
            <h2 className="text-sm font-semibold text-ink">{home("countriesHeading")}</h2>
            <ul className="flex flex-wrap gap-3">
              {countryCodes.map((code) => (
                <li key={code}>
                  <Link
                    href={`/doctors?country=${code}`}
                    className="press hover-lift surface-glass inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-semibold text-navy shadow-card"
                  >
                    {countries(code)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div
          className="anim-rise hidden lg:block"
          style={{ "--delay": "200ms" } as React.CSSProperties}
        >
          <HeroIllustration className="mx-auto w-full max-w-lg" />
        </div>
      </PageContainer>
    </section>
  );
}
