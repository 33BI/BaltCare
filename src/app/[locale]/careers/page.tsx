import { Briefcase, Globe2, HeartHandshake, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { careersEmail, roles } from "@/features/careers/roles";
import { resolveLocale } from "@/i18n/locale";

type CareersPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: CareersPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Careers" });
  return { title: t("title"), description: t("text") };
}

const values = [
  { key: "patients", icon: HeartHandshake },
  { key: "privacy", icon: ShieldCheck },
  { key: "region", icon: Globe2 },
  { key: "craft", icon: Sparkles },
] as const;

const steps = ["one", "two", "three"] as const;

export default async function CareersPage({ params }: CareersPageProps) {
  await resolveLocale(params);
  const t = await getTranslations("Careers");

  return (
    <PageContainer className="space-y-14 py-8 lg:py-12">
      <header className="gradient-brand gradient-live relative overflow-hidden rounded-3xl p-8 text-white shadow-pop sm:p-12">
        <div className="relative max-w-2xl space-y-4">
          <h1 className="text-white">{t("title")}</h1>
          <p className="text-lg text-white/90">{t("text")}</p>
          <a
            href="#roles"
            className="press inline-flex min-h-12 items-center rounded-control bg-surface px-6 font-semibold text-navy shadow-card transition-colors hover:bg-mint"
          >
            {t("viewRoles")}
          </a>
        </div>
      </header>

      <section aria-labelledby="values-heading" className="space-y-6">
        <h2 id="values-heading" className="text-navy">
          {t("valuesHeading")}
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ key, icon: Icon }) => (
            <li
              key={key}
              className="hover-lift space-y-3 rounded-card border border-line bg-surface p-6 shadow-card"
            >
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-mint text-teal-strong">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-navy">{t(`values.${key}.title`)}</h3>
              <p className="text-ink-muted">{t(`values.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="roles" aria-labelledby="roles-heading" className="scroll-mt-24 space-y-6">
        <div className="space-y-2">
          <h2 id="roles-heading" className="text-navy">
            {t("rolesHeading")}
          </h2>
          <p className="max-w-3xl rounded-control bg-warn-bg p-3 text-sm text-warn-text">
            {t("rolesNote")}
          </p>
        </div>
        <ul className="space-y-3">
          {roles.map((role) => (
            <li key={role.key}>
              <article className="hover-lift flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-5 shadow-card">
                <div className="space-y-1">
                  <h3 className="text-navy">{t(`roles.${role.key}.title`)}</h3>
                  <p className="text-ink-muted">{t(`roles.${role.key}.team`)}</p>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden="true" className="size-4 text-teal-strong" />
                      {role.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase aria-hidden="true" className="size-4 text-teal-strong" />
                      {t("fullTime")}
                    </span>
                  </p>
                </div>
                <a
                  href={`mailto:${careersEmail}?subject=${encodeURIComponent(t(`roles.${role.key}.title`))}`}
                  className="press inline-flex min-h-11 items-center rounded-control bg-brand px-5 font-semibold text-white shadow-brand transition-colors hover:bg-brand-hover"
                >
                  {t("apply")}
                </a>
              </article>
            </li>
          ))}
        </ul>
        <p className="text-ink-muted">
          {t("general")}{" "}
          <a
            href={`mailto:${careersEmail}`}
            className="font-semibold text-teal-strong hover:underline"
          >
            {careersEmail}
          </a>
        </p>
      </section>

      <section aria-labelledby="process-heading" className="space-y-6">
        <h2 id="process-heading" className="text-navy">
          {t("processHeading")}
        </h2>
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((key, index) => (
            <li
              key={key}
              className="space-y-2 rounded-card border border-line bg-surface p-6 shadow-card"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
              >
                {index + 1}
              </span>
              <h3 className="text-navy">{t(`steps.${key}.title`)}</h3>
              <p className="text-ink-muted">{t(`steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>
    </PageContainer>
  );
}
