import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type CheckEmailPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: CheckEmailPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Auth.checkEmail" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckEmailPage({ params }: CheckEmailPageProps) {
  await resolveLocale(params);
  const t = await getTranslations("Auth.checkEmail");

  return (
    <AuthCard title={t("title")} description={t("text")}>
      <p className="text-sm text-ink-muted">{t("hint")}</p>
      <Link href="/login" className="font-semibold text-teal-strong hover:underline">
        {t("toSignIn")}
      </Link>
    </AuthCard>
  );
}
