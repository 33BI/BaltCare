import {
  BadgeCheck,
  Bell,
  CalendarClock,
  ShieldCheck,
  Star,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type ProfessionalsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: ProfessionalsPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Professionals" });
  return { title: t("title"), description: t("text") };
}

const benefits: ReadonlyArray<{
  key: "schedule" | "verified" | "notifications" | "reviews" | "pricing" | "privacy";
  icon: LucideIcon;
}> = [
  { key: "schedule", icon: CalendarClock },
  { key: "verified", icon: BadgeCheck },
  { key: "notifications", icon: Bell },
  { key: "reviews", icon: Star },
  { key: "pricing", icon: Wallet },
  { key: "privacy", icon: ShieldCheck },
];

export default async function ProfessionalsPage({ params }: ProfessionalsPageProps) {
  await resolveLocale(params);
  const t = await getTranslations("Professionals");
  const steps = ["one", "two", "three"] as const;

  return (
    <PageContainer className="space-y-12 py-8 lg:py-12">
      <header className="gradient-brand relative overflow-hidden rounded-3xl p-8 text-white shadow-pop sm:p-12">
        <div className="relative max-w-2xl space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("title")}</h1>
          <p className="text-lg text-white/90">{t("text")}</p>
          <p className="text-sm font-semibold text-on-dark">{t("status")}</p>
          <Button asChild variant="secondary" className="mt-2">
            <Link href="/contact">{t("cta")}</Link>
          </Button>
        </div>
      </header>

      <section aria-labelledby="benefits-heading" className="space-y-6">
        <h2
          id="benefits-heading"
          className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl"
        >
          {t("benefitsHeading")}
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ key, icon: Icon }) => (
            <li
              key={key}
              className="hover-lift space-y-3 rounded-card border border-line bg-surface p-6 shadow-card"
            >
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-mint text-teal-strong">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <h3 className="text-lg font-semibold text-navy">{t(`benefits.${key}.title`)}</h3>
              <p className="text-ink-muted">{t(`benefits.${key}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="join-heading" className="space-y-6">
        <h2
          id="join-heading"
          className="text-2xl font-semibold tracking-tight text-navy sm:text-3xl"
        >
          {t("joinHeading")}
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
              <h3 className="text-lg font-semibold text-navy">{t(`steps.${key}.title`)}</h3>
              <p className="text-ink-muted">{t(`steps.${key}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="fair-heading"
        className="space-y-2 rounded-card border border-line bg-mint p-6"
      >
        <h2 id="fair-heading" className="text-xl font-semibold text-navy">
          {t("fairHeading")}
        </h2>
        <p className="text-ink">{t("fairText")}</p>
      </section>
    </PageContainer>
  );
}
