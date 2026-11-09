import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { RegisterForm } from "@/features/auth/components/register-form";
import { defaultAuthenticatedPath } from "@/features/auth/safe-redirect";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { getCurrentUser } from "@/server/auth/session";

type RegisterPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: RegisterPageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Auth.register" });
  return { title: t("title"), robots: { index: false } };
}

export default async function RegisterPage({ params }: RegisterPageProps) {
  const locale = await resolveLocale(params);
  if (await getCurrentUser()) {
    redirect({ href: defaultAuthenticatedPath, locale });
  }
  const t = await getTranslations("Auth.register");

  return (
    <AuthCard
      title={t("title")}
      description={t("description")}
      footer={
        <p>
          {t("haveAccount")}{" "}
          <Link href="/login" className="font-semibold text-teal-strong hover:underline">
            {t("signInLink")}
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
