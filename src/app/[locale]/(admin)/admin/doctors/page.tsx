import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { requirePlatformAdmin } from "@/features/admin/access";
import { setDoctorVerificationAction } from "@/features/admin/actions";
import { ScopeTabs } from "@/features/admin/components/scope-tabs";
import { VerificationForm } from "@/features/admin/components/verification-form";
import {
  listDoctorsForVerification,
  type VerificationStatus,
} from "@/features/admin/verification-service";
import { first } from "@/features/booking/params";
import { resolveLocale } from "@/i18n/locale";

type DoctorsProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const scopes = ["pending", "verified", "rejected", "all"] as const;

export async function generateMetadata({
  params,
}: Pick<DoctorsProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("doctors"), robots: { index: false } };
}

export default async function AdminDoctorsPage({ params, searchParams }: DoctorsProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const requested = first((await searchParams)["scope"]);
  const scope = scopes.find((candidate) => candidate === requested) ?? "pending";
  const status: VerificationStatus | undefined = scope === "all" ? undefined : scope;

  const [t, doctors] = await Promise.all([
    getTranslations("Admin.verification"),
    listDoctorsForVerification(status),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("doctorsTitle")}</h2>
      <p className="text-sm text-ink-muted">{t("rejectedHint")}</p>
      <ScopeTabs
        label={t("scopeLabel")}
        basePath="/admin/doctors"
        parameter="scope"
        current={scope}
        scopes={scopes.map((value) => ({ value, label: t(`scopes.${value}`) }))}
      />
      {doctors.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-4">
          {doctors.map((doctor) => (
            <li key={doctor.id}>
              <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-navy">{doctor.displayName}</h3>
                  <Badge tone={doctor.status === "verified" ? "success" : "warning"}>
                    {t(`statuses.${doctor.status}`)}
                  </Badge>
                  {doctor.isDemo ? <Badge>{t("demo")}</Badge> : null}
                </div>
                <p className="text-sm text-ink-muted">
                  {doctor.professionalTitle} · {t("worksAt")}: {doctor.clinicNames.join(", ")}
                </p>
                <VerificationForm
                  action={setDoctorVerificationAction}
                  id={doctor.id}
                  status={doctor.status}
                  note={doctor.note}
                />
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
