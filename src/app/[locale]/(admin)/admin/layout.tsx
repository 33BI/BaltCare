import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { PageContainer } from "@/components/shared/page-container";
import { requirePlatformAdmin } from "@/features/admin/access";
import { AdminNav } from "@/features/admin/components/admin-nav";
import { resolveLocale } from "@/i18n/locale";

export const dynamic = "force-dynamic";

type AdminLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function AdminLayout({ children, params }: AdminLayoutProps) {
  const locale = await resolveLocale(params);
  const admin = await requirePlatformAdmin(locale, { allowWithoutTwoFactor: true });
  const t = await getTranslations("Admin.workspace");

  return (
    <PageContainer className="space-y-6 py-8 lg:py-12">
      <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-10">
        <AdminNav securityOnly={!admin.twoFactorEnabled} />
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </PageContainer>
  );
}
