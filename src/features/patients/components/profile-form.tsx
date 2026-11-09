"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormNotice, SelectField, TextField } from "@/components/ui/fields";
import { createProfileSchema, type ProfileValues } from "@/features/auth/schemas";
import { locales } from "@/i18n/routing";
import { countryCodes } from "@/lib/countries";
import { updateProfileAction } from "../actions";

type ProfileFormProps = {
  email: string;
  initialValues: ProfileValues;
  cities: { slug: string; name: string; countryCode: string }[];
};

type Outcome = "saved" | "failed" | null;

export function ProfileForm({ email, initialValues, cities }: ProfileFormProps) {
  const t = useTranslations("Account.profile");
  const validation = useTranslations("Validation");
  const countries = useTranslations("Countries");
  const languages = useTranslations("LanguageSwitcher");
  const schema = useMemo(() => createProfileSchema(validation), [validation]);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileValues>({ resolver: zodResolver(schema), defaultValues: initialValues });

  function onSubmit(values: ProfileValues): void {
    setOutcome(null);
    startTransition(async () => {
      const result = await updateProfileAction(values);
      setOutcome(result.ok ? "saved" : "failed");
    });
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-xl space-y-4">
      {outcome === "saved" ? <FormNotice tone="success">{t("saved")}</FormNotice> : null}
      {outcome === "failed" ? <FormNotice tone="error">{t("failed")}</FormNotice> : null}
      <TextField
        id="profile-name"
        label={t("name")}
        autoComplete="name"
        error={errors.name?.message}
        {...register("name")}
      />
      <TextField
        id="profile-email"
        label={t("email")}
        hint={t("emailNote")}
        value={email}
        readOnly
        autoComplete="email"
      />
      <TextField
        id="profile-phone"
        label={t("phone")}
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...register("phone")}
      />
      <SelectField
        id="profile-language"
        label={t("language")}
        error={errors.preferredLanguage?.message}
        {...register("preferredLanguage")}
      >
        {locales.map((locale) => (
          <option key={locale} value={locale}>
            {languages(`names.${locale}`)}
          </option>
        ))}
      </SelectField>
      <SelectField
        id="profile-country"
        label={t("country")}
        error={errors.country?.message}
        {...register("country")}
      >
        <option value="">{t("notSet")}</option>
        {countryCodes.map((code) => (
          <option key={code} value={code}>
            {countries(code)}
          </option>
        ))}
      </SelectField>
      <SelectField
        id="profile-city"
        label={t("city")}
        error={errors.preferredCity?.message}
        {...register("preferredCity")}
      >
        <option value="">{t("notSet")}</option>
        {countryCodes.map((code) => (
          <optgroup key={code} label={countries(code)}>
            {cities
              .filter((city) => city.countryCode === code)
              .map((city) => (
                <option key={city.slug} value={city.slug}>
                  {city.name}
                </option>
              ))}
          </optgroup>
        ))}
      </SelectField>
      <Button type="submit" disabled={isPending}>
        {isPending ? t("saving") : t("save")}
      </Button>
    </form>
  );
}
