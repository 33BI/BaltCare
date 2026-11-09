import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  ActionForm,
  FormCheckbox,
  FormInput,
  FormSelect,
  SubmitButton,
} from "@/components/forms/action-form";
import { requirePlatformAdmin } from "@/features/admin/access";
import { createInsurerAction, updateInsurerAction } from "@/features/admin/actions";
import { listAllInsurers } from "@/features/insurance/insurance-repository";
import { resolveLocale } from "@/i18n/locale";
import { countryCodes } from "@/lib/countries";

type InsurersProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: InsurersProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("insurers"), robots: { index: false } };
}

export default async function AdminInsurersPage({ params }: InsurersProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const [t, countries, insurers] = await Promise.all([
    getTranslations("Insurance"),
    getTranslations("Countries"),
    listAllInsurers(),
  ]);
  const countryOptions = [
    { value: "", label: "—" },
    ...countryCodes.map((code) => ({ value: code, label: countries(code) })),
  ];

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("adminTitle")}</h2>
      <p className="max-w-2xl text-ink-muted">{t("adminText")}</p>
      <section
        aria-labelledby="add-insurer-heading"
        className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <h3 id="add-insurer-heading" className="text-lg font-semibold text-navy">
          {t("create")}
        </h3>
        <ActionForm action={createInsurerAction}>
          <FormInput name="slug" label={t("slug")} required />
          <FormInput name="name" label={t("name")} required />
          <FormSelect name="countryCode" label={t("country")} options={countryOptions} />
          <SubmitButton>{t("create")}</SubmitButton>
        </ActionForm>
      </section>
      {insurers.length === 0 ? <p className="text-ink-muted">{t("empty")}</p> : null}
      <ul className="space-y-3">
        {insurers.map((insurer) => (
          <li key={insurer.id}>
            <article className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card">
              <h3 className="text-lg font-semibold text-navy">{insurer.name}</h3>
              <p className="text-sm text-ink-muted">
                {insurer.slug}
                {insurer.isDemo ? ` · ${t("demo")}` : ""}
              </p>
              <ActionForm action={updateInsurerAction} hidden={{ id: insurer.id }}>
                <FormInput name="name" label={t("name")} defaultValue={insurer.name} required />
                <FormSelect
                  name="countryCode"
                  label={t("country")}
                  options={countryOptions}
                  defaultValue={insurer.countryCode ?? ""}
                />
                <FormCheckbox
                  name="isActive"
                  label={t("active")}
                  defaultChecked={insurer.isActive}
                />
                <SubmitButton>{t("update")}</SubmitButton>
              </ActionForm>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
