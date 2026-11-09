import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requirePlatformAdmin } from "@/features/admin/access";
import { getPlatformOverview } from "@/features/admin/audit-service";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type OverviewProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: OverviewProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("overview"), robots: { index: false } };
}

export default async function AdminOverviewPage({ params }: OverviewProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const [t, nav, overview] = await Promise.all([
    getTranslations("Admin.overview"),
    getTranslations("Admin.nav"),
    getPlatformOverview(new Date()),
  ]);
  const stats = [
    { key: "pendingClinics", value: overview.pendingClinics },
    { key: "pendingDoctors", value: overview.pendingDoctors },
    { key: "pendingReviews", value: overview.pendingReviews },
    { key: "users", value: overview.users },
    { key: "upcomingAppointments", value: overview.upcomingAppointments },
    { key: "failedNotifications", value: overview.failedNotifications },
  ] as const;

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{nav("overview")}</h2>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="rounded-card border border-line bg-surface p-4 shadow-card"
          >
            <dd className="text-3xl font-semibold text-navy">{stat.value}</dd>
            <dt className="text-sm text-ink-muted">{t(`stats.${stat.key}`)}</dt>
          </div>
        ))}
      </dl>
      <nav aria-label={t("shortcuts")}>
        <ul className="flex flex-wrap gap-2">
          {(["clinics", "doctors", "reviews", "audit"] as const).map((key) => (
            <li key={key}>
              <Link
                href={`/admin/${key}`}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm font-semibold text-navy hover:bg-mint"
              >
                {nav(key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
