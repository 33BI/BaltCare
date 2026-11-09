import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { listClinicMembers, requireClinicAccess } from "@/features/clinic-admin/access";
import { resolveLocale } from "@/i18n/locale";

type SettingsProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: SettingsProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("settings"), robots: { index: false } };
}

export default async function ClinicSettingsPage({ params }: SettingsProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const [t, workspace, members] = await Promise.all([
    getTranslations("ClinicAdmin.settings"),
    getTranslations("ClinicAdmin.workspace"),
    listClinicMembers(clinic.clinicId),
  ]);

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <dl className="grid gap-3 rounded-card border border-line bg-surface p-5 shadow-card sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-ink">{t("timeZone")}</dt>
          <dd className="text-ink-muted">{clinic.timeZone}</dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-ink">{t("verification")}</dt>
          <dd className="text-ink-muted">{workspace(`status.${clinic.verificationStatus}`)}</dd>
        </div>
      </dl>
      <section aria-labelledby="members-heading" className="space-y-3">
        <h3 id="members-heading" className="text-xl font-semibold text-navy">
          {t("members")}
        </h3>
        <ul className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
          {members.map((member) => (
            <li key={member.email} className="p-4">
              <p className="font-semibold text-ink">{member.name}</p>
              <p className="text-sm text-ink-muted">{member.email}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink-muted">{t("membersNote")}</p>
      </section>
    </>
  );
}
