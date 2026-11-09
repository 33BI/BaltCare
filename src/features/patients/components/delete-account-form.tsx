"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { authClient } from "@/features/auth/auth-client";
import { toAuthErrorKey, type AuthErrorKey } from "@/features/auth/auth-errors";
import { createDeleteAccountSchema, type DeleteAccountValues } from "@/features/auth/schemas";
import { useRouter } from "@/i18n/navigation";

export function DeleteAccountForm() {
  const t = useTranslations("Account.settings.delete");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const router = useRouter();
  const schema = useMemo(() => createDeleteAccountSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<DeleteAccountValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  async function onSubmit(values: DeleteAccountValues): Promise<void> {
    setFailure(null);
    const { error } = await authClient.deleteUser({ password: values.password });
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-xl space-y-4">
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="delete-password"
        label={t("password")}
        type="password"
        autoComplete="current-password"
        error={fieldErrors.password?.message}
        {...register("password")}
      />
      <div>
        <label className="flex min-h-11 items-start gap-3 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-navy"
            aria-describedby={fieldErrors.confirmation ? "delete-confirmation-error" : undefined}
            {...register("confirmation")}
          />
          {t("confirmation")}
        </label>
        {fieldErrors.confirmation ? (
          <p
            id="delete-confirmation-error"
            role="alert"
            className="mt-1 text-sm font-semibold text-danger-text"
          >
            {fieldErrors.confirmation.message}
          </p>
        ) : null}
      </div>
      <Button
        type="submit"
        disabled={isSubmitting}
        className="bg-danger-solid text-white hover:bg-danger-solid-hover"
      >
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
