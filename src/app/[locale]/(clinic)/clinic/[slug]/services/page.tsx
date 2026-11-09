import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { createServiceAction, updateServiceAction } from "@/features/clinic-admin/actions";
import {
  ActionForm,
  FormCheckbox,
  FormInput,
  FormSelect,
  SubmitButton,
} from "@/components/forms/action-form";
import { listClinicDoctors } from "@/features/clinic-admin/doctors-repository";
import { listClinicServices } from "@/features/clinic-admin/services-repository";
import { consultationTypes } from "@/features/search/search-criteria";
import { resolveLocale } from "@/i18n/locale";
import { formatEuroCents } from "@/lib/money";

type ServicesProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: ServicesProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("services"), robots: { index: false } };
}

function euroInput(priceCents: number): string {
  return (priceCents / 100).toFixed(2);
}

export default async function ClinicServicesPage({ params }: ServicesProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, common, intlLocale, doctors, services] = await Promise.all([
    getTranslations("ClinicAdmin.services"),
    getTranslations("Common"),
    getLocale(),
    listClinicDoctors(clinic.clinicId, locale),
    listClinicServices(clinic.clinicId, locale),
  ]);
  const pairs = doctors.flatMap((doctor) =>
    doctor.specialtyIds.map((specialtyId, index) => ({
      value: `${doctor.id}:${specialtyId}`,
      label: `${doctor.displayName} — ${doctor.specialtyNames[index] ?? ""}`,
    })),
  );

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <section
        aria-labelledby="add-service-heading"
        className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <h3 id="add-service-heading" className="text-lg font-semibold text-navy">
          {t("add")}
        </h3>
        {pairs.length === 0 ? (
          <p className="text-ink-muted">{t("needsDoctor")}</p>
        ) : (
          <ActionForm action={createServiceAction} hidden={{ clinicSlug: slug }}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormSelect name="doctorSpecialty" label={t("doctorSpecialty")} options={pairs} />
              <FormSelect
                name="consultationType"
                label={t("type")}
                options={consultationTypes.map((type) => ({
                  value: type,
                  label: common(`consultationType.${type}`),
                }))}
              />
              <FormInput name="name" label={t("name")} required />
              <FormInput
                name="durationMinutes"
                label={t("duration")}
                type="number"
                min={5}
                max={240}
                step={5}
                defaultValue={30}
                required
              />
              <FormInput
                name="price"
                label={t("price")}
                inputMode="decimal"
                defaultValue="40.00"
                required
              />
            </div>
            <SubmitButton>{t("create")}</SubmitButton>
          </ActionForm>
        )}
      </section>
      {services.length === 0 ? (
        <p className="text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="space-y-4">
          {services.map((service) => (
            <li key={service.id}>
              <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-navy">{service.name}</h3>
                  <Badge tone="mint">
                    {common(`consultationType.${service.consultationType}`)}
                  </Badge>
                  {service.isActive ? null : <Badge tone="warning">{t("inactive")}</Badge>}
                </div>
                <p className="text-sm text-ink-muted">
                  {service.doctorName} · {service.specialtyName} ·{" "}
                  {common("minutes", { count: service.durationMinutes })} ·{" "}
                  {formatEuroCents(service.priceCents, intlLocale)}
                </p>
                <details>
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-strong">
                    {t("edit")}
                  </summary>
                  <div className="pt-3">
                    <ActionForm action={updateServiceAction} hidden={{ clinicSlug: slug }}>
                      <input type="hidden" name="serviceId" value={service.id} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormInput
                          name="name"
                          label={t("name")}
                          defaultValue={service.name}
                          required
                        />
                        <FormInput
                          name="durationMinutes"
                          label={t("duration")}
                          type="number"
                          min={5}
                          max={240}
                          step={5}
                          defaultValue={service.durationMinutes}
                          required
                        />
                        <FormInput
                          name="price"
                          label={t("price")}
                          inputMode="decimal"
                          defaultValue={euroInput(service.priceCents)}
                          required
                        />
                      </div>
                      <FormCheckbox
                        name="isActive"
                        label={t("active")}
                        defaultChecked={service.isActive}
                      />
                      <SubmitButton>{t("save")}</SubmitButton>
                    </ActionForm>
                  </div>
                </details>
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
