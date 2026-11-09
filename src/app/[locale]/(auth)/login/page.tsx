import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeRedirectPath } from "@/features/auth/safe-redirect";
import { Link, redirect } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { getCurrentUser } from "@/server/auth/session";

type LoginPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<LoginPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Auth.login" });
  return { title: t("title"), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: LoginPageProps) {
  const locale = await resolveLocale(params);
  const { next } = await searchParams;
  const redirectTo = safeRedirectPath(Array.isArray(next) ? next[0] : next);

  if (await getCurrentUser()) {
    redirect({ href: redirectTo, locale });
  }
  const t = await getTranslations("Auth.login");

  return (
    <AuthCard
      title={t("title")}
      footer={
        <p>
          {t("noAccount")}{" "}
          <Link href="/register" className="font-semibold text-teal-strong hover:underline">
            {t("registerLink")}
          </Link>
        </p>
      }
    >
      <LoginForm redirectTo={redirectTo} />
    </AuthCard>
  );
}
