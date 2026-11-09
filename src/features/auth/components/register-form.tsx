"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, SelectField, TextField } from "@/components/ui/fields";
import { useRouter } from "@/i18n/navigation";
import { countryCodes } from "@/lib/countries";
import { authClient } from "../auth-client";
import { toAuthErrorKey, type AuthErrorKey } from "../auth-errors";
import { createRegisterSchema, minPasswordLength, type RegisterValues } from "../schemas";

export function RegisterForm() {
  const t = useTranslations("Auth.register");
  const errors = useTranslations("Auth.errors");
  const validation = useTranslations("Validation");
  const countries = useTranslations("Countries");
  const locale = useLocale();
  const router = useRouter();
  const schema = useMemo(() => createRegisterSchema(validation), [validation]);
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors: fieldErrors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
  });

  async function onSubmit(values: RegisterValues): Promise<void> {
    setFailure(null);
    const { error } = await authClient.signUp.email({
      name: values.name,
      email: values.email,
      password: values.password,
      country: values.country,
      preferredLanguage: locale,
      callbackURL: `/${locale}/account`,
    });
    if (error) {
      setFailure(toAuthErrorKey(error));
      return;
    }
    router.push("/check-email");
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="register-name"
        label={t("name")}
        autoComplete="name"
        error={fieldErrors.name?.message}
        {...register("name")}
      />
      <TextField
        id="register-email"
        label={t("email")}
        type="email"
        autoComplete="email"
        error={fieldErrors.email?.message}
        {...register("email")}
      />
      <SelectField
        id="register-country"
        label={t("country")}
        hint={t("countryHint")}
        error={fieldErrors.country?.message}
        defaultValue=""
        {...register("country")}
      >
        <option value="" disabled>
          {t("countryPlaceholder")}
        </option>
        {countryCodes.map((code) => (
          <option key={code} value={code}>
            {countries(code)}
          </option>
        ))}
      </SelectField>
      <TextField
        id="register-password"
        label={t("password")}
        hint={t("passwordHint", { count: minPasswordLength })}
        type="password"
        autoComplete="new-password"
        error={fieldErrors.password?.message}
        {...register("password")}
      />
      <TextField
        id="register-confirm"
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
