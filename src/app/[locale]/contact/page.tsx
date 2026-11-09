import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { OfficeCards } from "@/features/contact/components/office-cards";
import { resolveLocale } from "@/i18n/locale";

type ContactPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Contact" });
  return { title: t("title"), description: t("text") };
}

export default async function ContactPage({ params }: ContactPageProps) {
  await resolveLocale(params);
  const t = await getTranslations("Contact");

  return (
    <PageContainer className="space-y-10 py-8 lg:py-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-lg text-ink-muted">{t("text")}</p>
      </header>

      <OfficeCards />

      <div className="space-y-2 rounded-card bg-warn-bg p-4 text-sm text-warn-text">
        <p>{t("demoNote")}</p>
        <p className="font-semibold">{t("emergency")}</p>
      </div>
    </PageContainer>
  );
}
