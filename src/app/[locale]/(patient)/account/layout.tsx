import type { ReactNode } from "react";
import { PageContainer } from "@/components/shared/page-container";
import { AccountNav } from "@/features/patients/components/account-nav";
import { resolveLocale } from "@/i18n/locale";
import { requirePatient } from "@/server/auth/session";

type AccountLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function AccountLayout({ children, params }: AccountLayoutProps) {
  const locale = await resolveLocale(params);
  await requirePatient(locale);

  return (
    <PageContainer className="grid gap-6 py-8 lg:grid-cols-[14rem_1fr] lg:gap-10 lg:py-12">
      <AccountNav />
      <div className="min-w-0 space-y-6">{children}</div>
    </PageContainer>
  );
}
