import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { SpecialtyGrid } from "@/features/specialties/components/specialty-grid";
import { listSpecialties } from "@/features/specialties/specialty-repository";
import { resolveLocale } from "@/i18n/locale";

export const dynamic = "force-dynamic";

type SpecialtiesPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: SpecialtiesPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    title: t("specialtiesTitle"),
    description: t("specialtiesDescription"),
    alternates: { canonical: `/${locale}/specialties` },
  };
}

export default async function SpecialtiesPage({ params }: SpecialtiesPageProps) {
  const locale = await resolveLocale(params);
  const [specialties, t] = await Promise.all([
    listSpecialties(locale),
    getTranslations("Specialties"),
  ]);

  return (
    <PageContainer className="space-y-6 py-8 lg:py-12">
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <p className="max-w-2xl text-ink-muted">{t("intro")}</p>
      <SpecialtyGrid specialties={specialties} />
    </PageContainer>
  );
}
