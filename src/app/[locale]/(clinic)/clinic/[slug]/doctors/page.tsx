import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { createDoctorAction, updateDoctorAction } from "@/features/clinic-admin/actions";
import {
  ActionForm,
  FormCheckboxGroup,
  FormInput,
  FormTextarea,
  SubmitButton,
} from "@/components/forms/action-form";
import { listClinicDoctors, type ClinicDoctor } from "@/features/clinic-admin/doctors-repository";
import { doctorLanguageCodes } from "@/features/search/search-criteria";
import { listSpecialties } from "@/features/specialties/specialty-repository";
import { resolveLocale } from "@/i18n/locale";

type DoctorsProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: DoctorsProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("doctors"), robots: { index: false } };
}

async function DoctorFields({
  doctor,
  specialtyOptions,
}: {
  doctor?: ClinicDoctor;
  specialtyOptions: { id: string; name: string }[];
}) {
  const [t, common] = await Promise.all([
    getTranslations("ClinicAdmin.doctors"),
    getTranslations("Common"),
  ]);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          name="displayName"
          label={t("displayName")}
          defaultValue={doctor?.displayName ?? ""}
          required
        />
        <FormInput
          name="professionalTitle"
          label={t("professionalTitle")}
          defaultValue={doctor?.professionalTitle ?? ""}
          required
        />
        <FormInput
          name="yearsOfExperience"
          label={t("years")}
          type="number"
          min={0}
          max={70}
          defaultValue={doctor?.yearsOfExperience ?? ""}
        />
      </div>
      <FormTextarea
        name="biography"
        label={t("biography")}
        defaultValue={doctor?.biography ?? ""}
      />
      <FormCheckboxGroup
        name="specialtyIds"
        legend={t("specialties")}
        options={specialtyOptions.map((specialty) => ({
          value: specialty.id,
          label: specialty.name,
          checked: doctor?.specialtyIds.includes(specialty.id) ?? false,
        }))}
      />
      <FormCheckboxGroup
        name="languages"
        legend={t("languages")}
        options={doctorLanguageCodes.map((code) => ({
          value: code,
          label: common(`languages.${code}`),
          checked: doctor?.languages.includes(code) ?? false,
        }))}
      />
    </>
  );
}

export default async function ClinicDoctorsPage({ params }: DoctorsProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, doctors, specialties] = await Promise.all([
    getTranslations("ClinicAdmin.doctors"),
    listClinicDoctors(clinic.clinicId, locale),
    listSpecialties(locale),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <section
        aria-labelledby="add-doctor-heading"
        className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <h3 id="add-doctor-heading" className="text-lg font-semibold text-navy">
          {t("add")}
        </h3>
        <ActionForm action={createDoctorAction} hidden={{ clinicSlug: slug }}>
          <DoctorFields specialtyOptions={specialties} />
          <SubmitButton>{t("create")}</SubmitButton>
        </ActionForm>
      </section>
      {doctors.length === 0 ? (
        <p className="text-ink-muted">{t("empty")}</p>
      ) : (
        <ul className="space-y-4">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-navy">{doctor.displayName}</h3>
                  {doctor.verificationStatus === "verified" ? null : (
                    <Badge>{t("unverified")}</Badge>
                  )}
                </div>
                <p className="text-sm text-ink-muted">
                  {doctor.professionalTitle} · {doctor.specialtyNames.join(", ")}
                </p>
                {doctor.isShared ? (
                  <p className="text-sm text-ink-muted">{t("sharedNote")}</p>
                ) : (
                  <details className="group">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-strong">
                      {t("edit")}
                    </summary>
                    <div className="pt-3">
                      <ActionForm action={updateDoctorAction} hidden={{ clinicSlug: slug }}>
                        <input type="hidden" name="doctorId" value={doctor.id} />
                        <DoctorFields doctor={doctor} specialtyOptions={specialties} />
                        <SubmitButton>{t("save")}</SubmitButton>
                      </ActionForm>
                    </div>
                  </details>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
