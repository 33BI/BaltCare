import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import { requirePlatformAdmin } from "@/features/admin/access";
import { auditPageSize, listAuditActions, listAuditLog } from "@/features/admin/audit-service";
import { first } from "@/features/booking/params";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type AuditProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const resourceTypes = ["clinic", "doctor", "user", "specialty", "city", "review"] as const;

export async function generateMetadata({ params }: Pick<AuditProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("audit"), robots: { index: false } };
}

function pageHref(action: string | undefined, resource: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (action) {
    params.set("action", action);
  }
  if (resource) {
    params.set("resource", resource);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const text = params.toString();
  return text === "" ? "/admin/audit" : `/admin/audit?${text}`;
}

export default async function AdminAuditPage({ params, searchParams }: AuditProps) {
  const locale = await resolveLocale(params);
  await requirePlatformAdmin(locale);
  const query = await searchParams;
  const actions = await listAuditActions();
  const action = actions.find((candidate) => candidate === first(query["action"]));
  const resource = resourceTypes.find((candidate) => candidate === first(query["resource"]));
  const requestedPage = Number(first(query["page"]));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [t, users, intlLocale, { rows, total }] = await Promise.all([
    getTranslations("Admin.audit"),
    getTranslations("Admin.users"),
    getLocale(),
    listAuditLog(
      {
        ...(action ? { action } : {}),
        ...(resource ? { resourceType: resource } : {}),
      },
      page,
    ),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / auditPageSize));
  const stamp = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium", timeStyle: "medium" });

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <form method="get" aria-label={t("filtersLabel")} className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="audit-action" className="mb-1 block text-sm font-semibold text-ink">
            {t("action")}
          </label>
          <Select id="audit-action" name="action" defaultValue={action ?? ""}>
            <option value="">{t("all")}</option>
            {actions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="audit-resource" className="mb-1 block text-sm font-semibold text-ink">
            {t("resource")}
          </label>
          <Select id="audit-resource" name="resource" defaultValue={resource ?? ""}>
            <option value="">{t("all")}</option>
            {resourceTypes.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit">{t("apply")}</Button>
      </form>
      <p className="text-sm text-ink-muted">{t("total", { count: total })}</p>
      {rows.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id}>
              <article className="space-y-1 rounded-card border border-line bg-surface p-4 shadow-card">
                <p className="font-semibold text-navy">{row.action}</p>
                <p className="text-sm text-ink-muted">
                  {stamp.format(row.timestamp)} · {row.actorEmail ?? t("system")}
                  {row.actorName ? ` (${row.actorName})` : ""}
                </p>
                <p className="text-sm text-ink-muted">
                  {row.resourceType} · {row.resourceId}
                </p>
                {Object.keys(row.metadata).length > 0 ? (
                  <p className="text-sm text-ink">
                    <span className="font-semibold">{t("details")}: </span>
                    {Object.entries(row.metadata)
                      .map(([key, value]) => `${key}=${value ?? "–"}`)
                      .join(", ")}
                  </p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 ? (
        <nav
          aria-label={users("paginationLabel")}
          className="flex items-center justify-between gap-3"
        >
          {page > 1 ? (
            <Button asChild variant="secondary">
              <Link href={pageHref(action, resource, page - 1)}>{users("previous")}</Link>
            </Button>
          ) : (
            <span />
          )}
          <p className="text-sm text-ink-muted">{users("pageOf", { page, total: totalPages })}</p>
          {page < totalPages ? (
            <Button asChild variant="secondary">
              <Link href={pageHref(action, resource, page + 1)}>{users("next")}</Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}
