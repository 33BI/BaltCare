import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { SpecialtyGrid } from "@/features/specialties/components/specialty-grid";
import { listSpecialties } from "@/features/specialties/specialty-repository";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

export async function SpecialtiesSection({ locale }: { locale: Locale }) {
  const [specialties, home] = await Promise.all([listSpecialties(locale), getTranslations("Home")]);

  return (
    <section aria-labelledby="specialties-heading" className="py-16">
      <PageContainer className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h2 id="specialties-heading" className="text-3xl font-semibold tracking-tight text-navy">
            {home("specialtiesHeading")}
          </h2>
          <Link
            href="/specialties"
            className="text-sm font-semibold text-teal-strong hover:underline"
          >
            {home("seeAll")}
          </Link>
        </div>
        <SpecialtyGrid specialties={specialties} />
      </PageContainer>
    </section>
  );
}
