import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageContainer } from "@/components/shared/page-container";
import { Link } from "@/i18n/navigation";
import { OfficeCards } from "./office-cards";

export async function ContactSection() {
  const t = await getTranslations("Contact");

  return (
    <section aria-labelledby="contact-heading" className="py-16">
      <PageContainer className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 id="contact-heading" className="text-3xl font-semibold tracking-tight text-navy">
              {t("homeHeading")}
            </h2>
            <p className="text-ink-muted">{t("homeText")}</p>
          </div>
          <Link
            href="/contact"
            className="press inline-flex min-h-11 items-center gap-2 rounded-control border border-navy/25 bg-surface px-5 font-semibold text-navy shadow-card hover:bg-mint"
          >
            {t("allContacts")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <OfficeCards />
      </PageContainer>
    </section>
  );
}
