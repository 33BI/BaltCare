"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { Link, useRouter } from "@/i18n/navigation";
import { authClient } from "../auth-client";
import { TwoFactorStep } from "./two-factor-step";
import { toAuthErrorKey, type AuthErrorKey } from "../auth-errors";
import { createLoginSchema, type LoginValues } from "../schemas";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const t = useTranslations("Auth.login");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const router = useRouter();
  const schema = useMemo(() => createLoginSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const [needsCode, setNeedsCode] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginValues): Promise<void> {
    setFailure(null);
    const { data, error } = await authClient.signIn.email(values);
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
      setNeedsCode(true);
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }

  if (needsCode) {
    return <TwoFactorStep redirectTo={redirectTo} />;
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="login-email"
        label={t("email")}
        type="email"
        autoComplete="email"
        error={fieldErrors.email?.message}
        {...register("email")}
      />
      <TextField
        id="login-password"
        label={t("password")}
        type="password"
        autoComplete="current-password"
        error={fieldErrors.password?.message}
        {...register("password")}
      />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="font-semibold text-teal-strong hover:underline">
          {t("forgot")}
        </Link>
      </p>
    </form>
  );
}
