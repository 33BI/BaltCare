import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ActionForm, FormInput, FormSelect, SubmitButton } from "@/components/forms/action-form";
import { requirePlatformAdmin } from "@/features/admin/access";
import { createCityAction, updateCityAction } from "@/features/admin/actions";
import { listAdminCities } from "@/features/admin/catalog-service";
import { resolveLocale } from "@/i18n/locale";
import { countryCodes } from "@/lib/countries";

type CitiesProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: CitiesProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("cities"), robots: { index: false } };
}

export default async function AdminCitiesPage({ params }: CitiesProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const [t, countries, cities] = await Promise.all([
    getTranslations("Admin.cities"),
    getTranslations("Countries"),
    listAdminCities(),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <section
        aria-labelledby="add-city-heading"
        className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <h3 id="add-city-heading" className="text-lg font-semibold text-navy">
          {t("add")}
        </h3>
        <ActionForm action={createCityAction}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              name="countryCode"
              label={t("country")}
              options={countryCodes.map((code) => ({ value: code, label: countries(code) }))}
            />
            <FormInput name="slug" label={t("slug")} required />
            <FormInput name="name" label={t("name")} required />
            <FormInput name="latitude" label={t("latitude")} inputMode="decimal" required />
            <FormInput name="longitude" label={t("longitude")} inputMode="decimal" required />
          </div>
          <SubmitButton>{t("create")}</SubmitButton>
        </ActionForm>
      </section>
      <ul className="space-y-3">
        {cities.map((city) => (
          <li key={city.id}>
            <article className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card">
              <h3 className="text-lg font-semibold text-navy">{city.name}</h3>
              <p className="text-sm text-ink-muted">
                {countries(city.countryCode)} · {city.slug} · {city.latitude}, {city.longitude}
              </p>
              <details>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-strong">
                  {t("edit")}
                </summary>
                <div className="pt-3">
                  <ActionForm action={updateCityAction} hidden={{ id: city.id }}>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <FormInput name="name" label={t("name")} defaultValue={city.name} required />
                      <FormInput
                        name="latitude"
                        label={t("latitude")}
                        inputMode="decimal"
                        defaultValue={city.latitude}
                        required
                      />
                      <FormInput
                        name="longitude"
                        label={t("longitude")}
                        inputMode="decimal"
                        defaultValue={city.longitude}
                        required
                      />
                    </div>
                    <SubmitButton>{t("save")}</SubmitButton>
                  </ActionForm>
                </div>
              </details>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
