import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { first } from "@/features/booking/params";
import { requireClinicAccess } from "@/features/clinic-admin/access";
import { listClinicAppointments } from "@/features/clinic-admin/appointments-repository";
import { ClinicAppointmentCard } from "@/features/clinic-admin/components/clinic-appointment-card";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

type AppointmentsProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: Pick<AppointmentsProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "ClinicAdmin.nav" });
  return { title: t("appointments"), robots: { index: false } };
}

export default async function ClinicAppointmentsPage({ params, searchParams }: AppointmentsProps) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { clinic } = await requireClinicAccess(locale, slug);
  const scope = first((await searchParams)["scope"]) === "past" ? "past" : "upcoming";
  const now = new Date();

  const [t, appointments] = await Promise.all([
    getTranslations("ClinicAdmin.appointments"),
    listClinicAppointments(
      clinic.clinicId,
      scope === "past" ? { pastBefore: now } : { upcomingFrom: now },
    ),
  ]);
  const tabs = [
    { scope: "upcoming", label: t("upcoming") },
    { scope: "past", label: t("past") },
  ] as const;

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <nav aria-label={t("scopeLabel")}>
        <ul className="flex gap-2">
          {tabs.map((tab) => (
            <li key={tab.scope}>
              <Link
                href={`/clinic/${slug}/appointments?scope=${tab.scope}`}
                aria-current={scope === tab.scope ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold",
                  scope === tab.scope
                    ? "border-navy bg-brand text-white"
                    : "border-line bg-surface text-navy hover:bg-mint",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {appointments.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-3">
          {appointments.map((appointment) => (
            <li key={appointment.id}>
              <ClinicAppointmentCard
                appointment={appointment}
                clinicSlug={slug}
                timeZone={clinic.timeZone}
                now={now}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
