import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { updateClinicProfileAction } from "@/features/clinic-admin/actions";
import { getClinicProfileDetails } from "@/features/clinic-admin/clinic-profile-repository";
import { ActionForm, FormInput, SubmitButton } from "@/components/forms/action-form";
import { resolveLocale } from "@/i18n/locale";

type ProfileProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: ProfileProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("profile"), robots: { index: false } };
}

export default async function ClinicProfilePage({ params }: ProfileProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, details] = await Promise.all([
    getTranslations("ClinicAdmin.profile"),
    getClinicProfileDetails(clinic.clinicId),
  ]);
  if (!details) {
    notFound();
  }

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <dl className="grid gap-3 rounded-card border border-line bg-surface p-5 shadow-card sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-ink">{t("legalName")}</dt>
          <dd className="text-ink-muted">{details.legalName}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink">{t("city")}</dt>
          <dd className="text-ink-muted">{details.cityName}</dd>
        </div>
      </dl>
      <p className="text-sm text-ink-muted">{t("readOnlyNote")}</p>
      <ActionForm
        action={updateClinicProfileAction}
        hidden={{ clinicSlug: slug }}
        className="max-w-xl"
      >
        <FormInput
          name="displayName"
          label={t("displayName")}
          defaultValue={details.displayName}
          required
        />
        <FormInput name="address" label={t("address")} defaultValue={details.address} required />
        <FormInput
          name="contactPhone"
          label={t("phone")}
          type="tel"
          defaultValue={details.contactPhone ?? ""}
        />
        <FormInput
          name="contactEmail"
          label={t("email")}
          type="email"
          defaultValue={details.contactEmail ?? ""}
        />
        <SubmitButton>{t("save")}</SubmitButton>
      </ActionForm>
    </>
  );
}
