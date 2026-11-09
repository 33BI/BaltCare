import {
  Bell,
  CalendarCheck,
  CalendarX,
  ChevronDown,
  Info,
  Mail,
  Phone,
  ShieldCheck,
  Star,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { supportContact } from "@/features/contact/office";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type FaqPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: FaqPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Faq" });
  return { title: t("title"), description: t("text") };
}

const questions: ReadonlyArray<{
  key: "book" | "cancel" | "account" | "reminders" | "payment" | "privacy" | "demo" | "reviews";
  icon: LucideIcon;
}> = [
  { key: "book", icon: CalendarCheck },
  { key: "cancel", icon: CalendarX },
  { key: "account", icon: UserRound },
  { key: "reminders", icon: Bell },
  { key: "payment", icon: Wallet },
  { key: "privacy", icon: ShieldCheck },
  { key: "demo", icon: Info },
  { key: "reviews", icon: Star },
];

export default async function FaqPage({ params }: FaqPageProps) {
  await resolveLocale(params);
  const [t, help] = await Promise.all([getTranslations("Faq"), getTranslations("Help")]);

  return (
    <PageContainer className="space-y-10 py-8 lg:py-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          {t("title")}
        </h1>
        <p className="text-lg text-ink-muted">{t("text")}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <ul className="space-y-3">
          {questions.map(({ key, icon: Icon }, index) => (
            <li key={key}>
              <details
                open={index === 0}
                className="group rounded-card border border-line bg-surface shadow-card transition-shadow open:border-teal/40 open:shadow-pop"
              >
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 p-4 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-strong transition-colors group-open:bg-accent group-open:text-white">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="flex-1">{t(`items.${key}.question`)}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 shrink-0 text-teal-strong transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <div className="border-t border-line px-5 py-4 pl-[4.75rem]">
                  <p className="text-ink-muted">{t(`items.${key}.answer`)}</p>
                </div>
              </details>
            </li>
          ))}
        </ul>

        <aside
          aria-labelledby="faq-help-heading"
          className="gradient-brand space-y-4 rounded-3xl p-6 text-white shadow-pop lg:sticky lg:top-24"
        >
          <h2 id="faq-help-heading" className="text-2xl font-semibold">
            {t("stillNeedHelp")}
          </h2>
          <p className="text-white/90">{help("chat.talkTitle")}</p>
          <ul className="space-y-2">
            <li>
              <Link
                href="/contact"
                className="press flex min-h-12 items-center justify-center rounded-control bg-surface px-4 font-semibold text-navy shadow-card transition-colors hover:bg-mint"
              >
                {t("contactLink")}
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${supportContact.email}`}
                className="press flex min-h-12 items-center justify-center gap-2 rounded-control border border-white/40 px-4 font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Mail aria-hidden="true" className="size-5" />
                {supportContact.email}
              </a>
            </li>
            <li>
              <a
                href={`tel:${supportContact.phone.replace(/\s/g, "")}`}
                className="press flex min-h-12 items-center justify-center gap-2 rounded-control border border-white/40 px-4 font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Phone aria-hidden="true" className="size-5" />
                {supportContact.phone}
              </a>
            </li>
          </ul>
        </aside>
      </div>
    </PageContainer>
  );
}
