import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ActionForm, FormCheckboxGroup, SubmitButton } from "@/components/forms/action-form";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { saveClinicInsurersAction } from "@/features/insurance/actions";
import {
  listActiveInsurers,
  listDeclaredInsurerIds,
} from "@/features/insurance/insurance-repository";
import { resolveLocale } from "@/i18n/locale";

type InsuranceProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: InsuranceProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("insurance"), robots: { index: false } };
}

export default async function ClinicInsurancePage({ params }: InsuranceProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, insurers, declared] = await Promise.all([
    getTranslations("Insurance"),
    listActiveInsurers(),
    listDeclaredInsurerIds(clinic.clinicId),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("pageTitle")}</h2>
      <p className="max-w-2xl text-ink-muted">{t("pageText")}</p>
      <p className="max-w-2xl text-sm text-ink-muted">{t("disclaimer")}</p>
      {insurers.length === 0 ? (
        <p className="text-ink-muted">{t("empty")}</p>
      ) : (
        <ActionForm
          action={saveClinicInsurersAction}
          hidden={{ clinicSlug: slug }}
          className="max-w-xl"
        >
          <FormCheckboxGroup
            name="insurerIds"
            legend={t("declaredHeading")}
            options={insurers.map((insurer) => ({
              value: insurer.id,
              label: insurer.name,
              checked: declared.has(insurer.id),
            }))}
          />
          <SubmitButton>{t("save")}</SubmitButton>
        </ActionForm>
      )}
    </>
  );
}
