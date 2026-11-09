"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { Link } from "@/i18n/navigation";
import { authClient } from "../auth-client";
import { toAuthErrorKey, type AuthErrorKey } from "../auth-errors";
import { createResetPasswordSchema, minPasswordLength, type ResetPasswordValues } from "../schemas";

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("Auth.reset");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const schema = useMemo(() => createResetPasswordSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordValues): Promise<void> {
    setFailure(null);
    const { error } = await authClient.resetPassword({ newPassword: values.password, token });
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <FormNotice tone="success">{t("success")}</FormNotice>
        <Link href="/login" className="font-semibold text-teal-strong hover:underline">
          {t("toSignIn")}
        </Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="reset-password"
        label={t("password")}
        hint={t("passwordHint", { count: minPasswordLength })}
        type="password"
        autoComplete="new-password"
        error={fieldErrors.password?.message}
        {...register("password")}
      />
      <TextField
        id="reset-confirm"
        label={t("confirmPassword")}
        type="password"
        autoComplete="new-password"
        error={fieldErrors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
