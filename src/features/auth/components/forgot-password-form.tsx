"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { authClient } from "../auth-client";
import { toAuthErrorKey, type AuthErrorKey } from "../auth-errors";
import { createForgotPasswordSchema, type ForgotPasswordValues } from "../schemas";

export function ForgotPasswordForm() {
  const t = useTranslations("Auth.forgot");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const locale = useLocale();
  const schema = useMemo(() => createForgotPasswordSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues): Promise<void> {
    setFailure(null);
    const { error } = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: `/${locale}/reset-password`,
    });
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    setSent(true);
  }

  if (sent) {
    return <FormNotice tone="success">{t("sent")}</FormNotice>;
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="forgot-email"
        label={t("email")}
        type="email"
        autoComplete="email"
        error={fieldErrors.email?.message}
        {...register("email")}
      />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
