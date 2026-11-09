import {
  CalendarCheck,
  ChevronRight,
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
    <section aria-labelledby="how-heading" className="py-16">
      <PageContainer className="space-y-10">
        <h2
          id="how-heading"
          className="scroll-rise text-3xl font-semibold tracking-tight text-navy"
        >
          {t("howHeading")}
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className="scroll-rise hover-lift group relative flex flex-col gap-4 rounded-card border border-line bg-surface p-6 shadow-card"
              style={{ "--delay": `${index * 120}ms` } as React.CSSProperties}
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-mint text-teal-strong transition-colors duration-300 group-hover:bg-accent group-hover:text-white">
                  <Icon aria-hidden="true" className="size-7" />
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex size-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
                >
                  {index + 1}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-semibold text-navy">
                  {index + 1}. {t(`steps.${key}.title`)}
                </h3>
                <p className="text-ink-muted">{t(`steps.${key}.text`)}</p>
              </div>
              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-5 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface text-teal-strong shadow-card md:inline-flex"
                >
                  <ChevronRight className="size-5" />
                </span>
              ) : null}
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
    <section aria-labelledby="why-heading" className="py-16">
      <PageContainer className="space-y-8">
        <h2
          id="why-heading"
          className="scroll-rise text-3xl font-semibold tracking-tight text-navy"
        >
          {t("whyHeading")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className="scroll-rise hover-lift group space-y-3 rounded-card border border-line bg-surface p-6 shadow-card"
              style={{ "--delay": `${index * 80}ms` } as React.CSSProperties}
            >
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-mint text-teal-strong transition-colors duration-300 group-hover:bg-accent group-hover:text-white">
                <Icon aria-hidden="true" className="size-6" />
              </span>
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
    <section id="clinics" aria-labelledby="clinics-heading" className="scroll-mt-4 pb-20">
      <PageContainer>
        <div className="gradient-brand scroll-rise relative overflow-hidden rounded-3xl p-8 text-white shadow-card sm:p-12">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            className="anim-drift pointer-events-none absolute -top-16 -right-16 size-80 opacity-25"
          >
            <circle cx="200" cy="200" r="190" fill="none" stroke="#ddf5ee" strokeWidth="2" />
            <circle cx="200" cy="200" r="130" fill="none" stroke="#ddf5ee" strokeWidth="2" />
            <circle cx="200" cy="200" r="70" fill="#ddf5ee" fillOpacity="0.35" />
            <path
              d="M200 150v100M150 200h100"
              stroke="#ffffff"
              strokeWidth="14"
              strokeLinecap="round"
            />
          </svg>
          <div className="relative space-y-3">
            <h2 id="clinics-heading" className="text-3xl font-semibold tracking-tight">
              {t("clinicsHeading")}
            </h2>
            <p className="max-w-2xl text-white/90">{t("clinicsText")}</p>
            <p className="text-sm font-semibold text-on-dark">{t("clinicsNote")}</p>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
