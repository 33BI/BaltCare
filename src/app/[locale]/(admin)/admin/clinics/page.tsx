import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { requirePlatformAdmin } from "@/features/admin/access";
import { setClinicVerificationAction } from "@/features/admin/actions";
import { ScopeTabs } from "@/features/admin/components/scope-tabs";
import { VerificationForm } from "@/features/admin/components/verification-form";
import {
  listClinicsForVerification,
  type VerificationStatus,
} from "@/features/admin/verification-service";
import { first } from "@/features/booking/params";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type ClinicsProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const scopes = ["pending", "verified", "rejected", "all"] as const;

export async function generateMetadata({
  params,
}: Pick<ClinicsProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("clinics"), robots: { index: false } };
}

export default async function AdminClinicsPage({ params, searchParams }: ClinicsProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const requested = first((await searchParams)["scope"]);
  const scope = scopes.find((candidate) => candidate === requested) ?? "pending";
  const status: VerificationStatus | undefined = scope === "all" ? undefined : scope;

  const [t, countries, clinics] = await Promise.all([
    getTranslations("Admin.verification"),
    getTranslations("Countries"),
    listClinicsForVerification(status),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("clinicsTitle")}</h2>
      <p className="text-sm text-ink-muted">{t("rejectedHint")}</p>
      <ScopeTabs
        label={t("scopeLabel")}
        basePath="/admin/clinics"
        parameter="scope"
        current={scope}
        scopes={scopes.map((value) => ({ value, label: t(`scopes.${value}`) }))}
      />
      {clinics.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-4">
          {clinics.map((clinic) => (
            <li key={clinic.id}>
              <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-navy">
                    <Link href={`/clinics/${clinic.slug}`} className="hover:underline">
                      {clinic.displayName}
                    </Link>
                  </h3>
                  <Badge tone={clinic.status === "verified" ? "success" : "warning"}>
                    {t(`statuses.${clinic.status}`)}
                  </Badge>
                  {clinic.isDemo ? <Badge>{t("demo")}</Badge> : null}
                </div>
                <p className="text-sm text-ink-muted">
                  {t("legalName")}: {clinic.legalName} · {clinic.cityName},{" "}
                  {countries(clinic.countryCode)}
                </p>
                <VerificationForm
                  action={setClinicVerificationAction}
                  id={clinic.id}
                  status={clinic.status}
                  note={clinic.note}
                />
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
