import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { HomeSearchForm } from "@/features/search/components/home-search-form";
import { Link } from "@/i18n/navigation";
import { countryCodes } from "@/lib/countries";

export async function HeroSection() {
  const [home, countries] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Countries"),
  ]);

  return (
    <section className="bg-linear-to-b from-mint/60 to-sky">
      <PageContainer className="space-y-8 py-12 sm:py-16 lg:py-24">
        <div className="max-w-3xl space-y-4">
          <h1 className="text-4xl leading-tight font-semibold text-navy sm:text-5xl">
            {home("title")}
          </h1>
          <p className="text-lg text-ink-muted">{home("text")}</p>
        </div>
        <div className="max-w-3xl space-y-4">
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
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">{home("countriesHeading")}</h2>
          <ul className="flex flex-wrap gap-3">
            {countryCodes.map((code) => (
              <li key={code}>
                <Link
                  href={`/doctors?country=${code}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-semibold text-navy shadow-card transition-colors hover:bg-mint"
                >
                  {countries(code)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </PageContainer>
    </section>
  );
}
