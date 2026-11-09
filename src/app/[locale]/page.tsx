import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { countryCodes } from "@/lib/countries";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [home, countries] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Countries"),
  ]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
      <div className="max-w-3xl space-y-6">
        <h1 className="text-3xl leading-tight font-semibold text-navy sm:text-4xl lg:text-5xl">
          {home("title")}
        </h1>
        <p className="text-lg text-ink-muted">{home("text")}</p>
        <p className="rounded-card border border-line bg-surface p-4 text-sm text-ink shadow-card">
          {home("status")}
        </p>
        <h2 className="sr-only">{countries("heading")}</h2>
        <ul className="flex flex-wrap gap-3">
          {countryCodes.map((code) => (
            <li
              key={code}
              className="rounded-full bg-mint px-4 py-2 text-sm font-semibold text-navy"
            >
              {countries(code)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
