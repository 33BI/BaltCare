import {
  CalendarCheck,
  Euro,
  Languages,
  type LucideIcon,
  MapPinned,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";

const steps: ReadonlyArray<{ key: "search" | "compare" | "book"; icon: LucideIcon }> = [
  { key: "search", icon: Search },
  { key: "compare", icon: Stethoscope },
  { key: "book", icon: CalendarCheck },
];

const reasons: ReadonlyArray<{
  key: "region" | "language" | "prices" | "privacy";
  icon: LucideIcon;
}> = [
  { key: "region", icon: MapPinned },
  { key: "language", icon: Languages },
  { key: "prices", icon: Euro },
  { key: "privacy", icon: ShieldCheck },
];

export async function HowItWorksSection() {
  const t = await getTranslations("Home");

  return (
    <section aria-labelledby="how-heading" className="bg-surface py-12">
      <PageContainer className="space-y-6">
        <h2 id="how-heading" className="text-2xl font-semibold text-navy">
          {t("howHeading")}
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(({ key, icon: Icon }, index) => (
            <li key={key} className="space-y-2">
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-mint text-teal-strong">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg font-semibold text-navy">
                {index + 1}. {t(`steps.${key}.title`)}
              </h3>
              <p className="text-ink-muted">{t(`steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </PageContainer>
    </section>
  );
}

export async function WhyBaltCareSection() {
  const t = await getTranslations("Home");

  return (
    <section aria-labelledby="why-heading" className="py-12">
      <PageContainer className="space-y-6">
        <h2 id="why-heading" className="text-2xl font-semibold text-navy">
          {t("whyHeading")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ key, icon: Icon }) => (
            <li
              key={key}
              className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card"
            >
              <Icon aria-hidden="true" className="size-6 text-teal-strong" />
              <h3 className="text-lg font-semibold text-navy">{t(`why.${key}.title`)}</h3>
              <p className="text-sm text-ink-muted">{t(`why.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}

export async function ClinicPartnershipSection() {
  const t = await getTranslations("Home");

  return (
    <section id="clinics" aria-labelledby="clinics-heading" className="scroll-mt-4 pb-16">
      <PageContainer>
        <div className="space-y-3 rounded-card bg-navy p-6 text-white sm:p-10">
          <h2 id="clinics-heading" className="text-2xl font-semibold">
            {t("clinicsHeading")}
          </h2>
          <p className="max-w-2xl text-white/90">{t("clinicsText")}</p>
          <p className="text-sm font-semibold text-mint">{t("clinicsNote")}</p>
        </div>
      </PageContainer>
    </section>
  );
}
