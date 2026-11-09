import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ActionForm, FormInput, SubmitButton } from "@/components/forms/action-form";
import { requirePlatformAdmin } from "@/features/admin/access";
import { createSpecialtyAction, updateSpecialtyAction } from "@/features/admin/actions";
import { listAdminSpecialties, type AdminSpecialty } from "@/features/admin/catalog-service";
import { resolveLocale } from "@/i18n/locale";

type SpecialtiesProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: SpecialtiesProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("specialties"), robots: { index: false } };
}

async function NameFields({ specialty }: { specialty?: AdminSpecialty }) {
  const t = await getTranslations("Admin.specialties");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormInput
        name="nameEn"
        label={t("nameEn")}
        defaultValue={specialty?.names.en ?? ""}
        required
      />
      <FormInput
        name="nameLv"
        label={t("nameLv")}
        defaultValue={specialty?.names.lv ?? ""}
        required
      />
      <FormInput
        name="nameLt"
        label={t("nameLt")}
        defaultValue={specialty?.names.lt ?? ""}
        required
      />
      <FormInput
        name="nameEt"
        label={t("nameEt")}
        defaultValue={specialty?.names.et ?? ""}
        required
      />
      <FormInput
        name="sortOrder"
        label={t("sortOrder")}
        type="number"
        min={0}
        max={1000}
        defaultValue={specialty?.sortOrder ?? 100}
        required
      />
    </div>
  );
}

export default async function AdminSpecialtiesPage({ params }: SpecialtiesProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const [t, specialties] = await Promise.all([
    getTranslations("Admin.specialties"),
    listAdminSpecialties(),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <section
        aria-labelledby="add-specialty-heading"
        className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <h3 id="add-specialty-heading" className="text-lg font-semibold text-navy">
          {t("add")}
        </h3>
        <ActionForm action={createSpecialtyAction}>
          <FormInput name="slug" label={t("slug")} required />
          <NameFields />
          <SubmitButton>{t("create")}</SubmitButton>
        </ActionForm>
      </section>
      <ul className="space-y-3">
        {specialties.map((specialty) => (
          <li key={specialty.id}>
            <article className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card">
              <h3 className="text-lg font-semibold text-navy">{specialty.names[locale]}</h3>
              <p className="text-sm text-ink-muted">{specialty.slug}</p>
              <details>
                <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-strong">
                  {t("edit")}
                </summary>
                <div className="pt-3">
                  <ActionForm action={updateSpecialtyAction} hidden={{ id: specialty.id }}>
                    <NameFields specialty={specialty} />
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
