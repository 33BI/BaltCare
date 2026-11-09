"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { authClient } from "@/features/auth/auth-client";
import { toAuthErrorKey, type AuthErrorKey } from "@/features/auth/auth-errors";
import {
  createChangePasswordSchema,
  minPasswordLength,
  type ChangePasswordValues,
} from "@/features/auth/schemas";

export function ChangePasswordForm() {
  const t = useTranslations("Account.settings.password");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const schema = useMemo(() => createChangePasswordSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: ChangePasswordValues): Promise<void> {
    setFailure(null);
    setDone(false);
    const { error } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: true,
    });
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    reset();
    setDone(true);
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-xl space-y-4">
      {done ? <FormNotice tone="success">{t("success")}</FormNotice> : null}
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="change-current"
        label={t("current")}
        type="password"
        autoComplete="current-password"
        error={fieldErrors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <TextField
        id="change-new"
        label={t("new")}
        hint={t("hint", { count: minPasswordLength })}
        type="password"
        autoComplete="new-password"
        error={fieldErrors.newPassword?.message}
        {...register("newPassword")}
      />
      <TextField
        id="change-confirm"
        label={t("confirm")}
        type="password"
        autoComplete="new-password"
        error={fieldErrors.confirmPassword?.message}
        {...register("confirmPassword")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
