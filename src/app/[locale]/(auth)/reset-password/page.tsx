import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { FormNotice } from "@/components/ui/fields";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type ResetPasswordPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: Pick<ResetPasswordPageProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Auth.reset" });
  return { title: t("title"), robots: { index: false } };
}

export default async function ResetPasswordPage({ params, searchParams }: ResetPasswordPageProps) {
  await resolveLocale(params);
  const { token, error } = await searchParams;
  const tokenValue = Array.isArray(token) ? token[0] : token;
  const t = await getTranslations("Auth.reset");
  const errors = await getTranslations("Auth.errors");

  return (
    <AuthCard title={t("title")}>
      {tokenValue && !error ? (
        <ResetPasswordForm token={tokenValue} />
      ) : (
        <div className="space-y-4">
          <FormNotice tone="error">{errors("invalidToken")}</FormNotice>
          <Link href="/forgot-password" className="font-semibold text-teal-strong hover:underline">
            {t("requestNew")}
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
