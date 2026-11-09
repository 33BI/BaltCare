import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PageContainer } from "@/components/shared/page-container";
import { Badge } from "@/components/ui/badge";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { ClinicNav } from "@/features/clinic-admin/components/clinic-nav";
import { resolveLocale } from "@/i18n/locale";

export const dynamic = "force-dynamic";

type ClinicLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string; slug: string }>;
};

export default async function ClinicLayout({ children, params }: ClinicLayoutProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const t = await getTranslations("ClinicAdmin.workspace");

  return (
    <PageContainer className="space-y-6 py-8 lg:py-12">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-ink-muted">{t("title")}</p>
        <Badge tone={clinic.verificationStatus === "verified" ? "success" : "warning"}>
          {t(`status.${clinic.verificationStatus}`)}
        </Badge>
      </div>
      <h1 className="-mt-3 text-3xl font-semibold text-navy">{clinic.displayName}</h1>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-10">
        <ClinicNav slug={slug} />
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </PageContainer>
  );
}
