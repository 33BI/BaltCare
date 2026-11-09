import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PageContainer } from "@/components/shared/page-container";
import { listClinicMemberships } from "@/features/clinic-admin/access";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { getCurrentUser, redirectToLogin } from "@/server/auth/session";

export const dynamic = "force-dynamic";

type ClinicIndexProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: ClinicIndexProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.workspace" });
  return { title: t("title"), robots: { index: false } };
}

export default async function ClinicIndexPage({ params }: ClinicIndexProps) {
  const locale = await resolveLocale(params);
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale, "/clinic");
  }
  if (user.role !== "clinic_admin") {
    return notFound();
  }
  const clinics = await listClinicMemberships(user.id);
  const [only] = clinics;
  if (clinics.length === 1 && only) {
    return redirect(`/${locale}/clinic/${only.slug}`);
  }
  if (clinics.length === 0) {
    return notFound();
  }
  const t = await getTranslations("ClinicAdmin.workspace");

  return (
    <PageContainer className="space-y-6 py-8 lg:py-12">
      <h1 className="text-3xl font-semibold text-navy">{t("pickTitle")}</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {clinics.map((clinic) => (
          <li key={clinic.slug}>
            <Link
              href={`/clinic/${clinic.slug}`}
              className="block rounded-card border border-line bg-surface p-5 text-lg font-semibold text-navy shadow-card hover:bg-mint"
            >
              {clinic.displayName}
            </Link>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
