import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm, FormSelect, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requirePlatformAdmin } from "@/features/admin/access";
import {
  addClinicAdministratorAction,
  removeClinicAdministratorAction,
  setUserStatusAction,
} from "@/features/admin/actions";
import { listUsers, usersPageSize } from "@/features/admin/users-service";
import { listClinicsForVerification } from "@/features/admin/verification-service";
import { first } from "@/features/booking/params";
import { Link } from "@/i18n/navigation";
import { resolveLocale } from "@/i18n/locale";

type UsersProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Pick<UsersProps, "params">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Admin.nav" });
  return { title: t("users"), robots: { index: false } };
}

function pageHref(query: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (query) {
    params.set("q", query);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const text = params.toString();
  return text === "" ? "/admin/users" : `/admin/users?${text}`;
}

export default async function AdminUsersPage({ params, searchParams }: UsersProps) {
  const locale = await resolveLocale(params);
  const admin = await requirePlatformAdmin(locale);
  const query = await searchParams;
  const search = first(query["q"])?.trim().slice(0, 80) || undefined;
  const requestedPage = Number(first(query["page"]));
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [t, intlLocale, { users, total }, clinics] = await Promise.all([
    getTranslations("Admin.users"),
    getLocale(),
    listUsers(search, page),
    listClinicsForVerification(undefined, 500),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / usersPageSize));
  const date = new Intl.DateTimeFormat(intlLocale, { dateStyle: "medium" });

  return (
    <>
      <h2 className="text-2xl font-semibold text-navy">{t("title")}</h2>
      <form method="get" role="search" className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor="user-search" className="mb-1 block text-sm font-semibold text-ink">
            {t("searchLabel")}
          </label>
          <input
            id="user-search"
            name="q"
            type="search"
            maxLength={80}
            defaultValue={search ?? ""}
            className="min-h-11 w-full rounded-control border border-line bg-surface px-3 text-base text-ink"
          />
        </div>
        <Button type="submit">{t("search")}</Button>
      </form>
      <p className="text-sm text-ink-muted">{t("results", { count: total })}</p>
      {users.length === 0 ? (
        <p className="rounded-card border border-line bg-surface p-5 text-ink-muted shadow-card">
          {t("empty")}
        </p>
      ) : (
        <ul className="space-y-4">
          {users.map((row) => {
            const isSelf = row.id === admin.id;
            const canSuspend = !isSelf && row.role !== "platform_admin";
            return (
              <li key={row.id}>
                <article className="space-y-3 rounded-card border border-line bg-surface p-5 shadow-card">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-navy">{row.name}</h3>
                    {isSelf ? <Badge tone="mint">{t("you")}</Badge> : null}
                    <Badge tone="mint">{t(`roles.${row.role}`)}</Badge>
                    <Badge tone={row.status === "active" ? "success" : "warning"}>
                      {t(`statuses.${row.status}`)}
                    </Badge>
                    {row.twoFactorEnabled ? <Badge>{t("twoFactor")}</Badge> : null}
                  </div>
                  <p className="text-sm text-ink-muted">
                    {row.email} · {row.emailVerified ? t("emailVerified") : t("emailUnverified")} ·{" "}
                    {date.format(row.createdAt)}
                  </p>
                  {canSuspend ? (
                    <ActionForm
                      action={setUserStatusAction}
                      hidden={{
                        userId: row.id,
                        status: row.status === "active" ? "suspended" : "active",
                      }}
                    >
                      <SubmitButton variant="secondary">
                        {row.status === "active" ? t("suspend") : t("reactivate")}
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-ink">{t("clinics")}</h4>
                    {row.clinics.length === 0 ? (
                      <p className="text-sm text-ink-muted">{t("noClinics")}</p>
                    ) : (
                      <ul className="space-y-1">
                        {row.clinics.map((clinic) => (
                          <li key={clinic.id}>
                            <ActionForm
                              action={removeClinicAdministratorAction}
                              hidden={{ userId: row.id, clinicId: clinic.id }}
                              className="flex flex-wrap items-center gap-3 space-y-0"
                            >
                              <span className="text-ink">{clinic.displayName}</span>
                              <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
                                {t("removeAdmin")}
                              </SubmitButton>
                            </ActionForm>
                          </li>
                        ))}
                      </ul>
                    )}
                    <details>
                      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-teal-strong">
                        {t("addAdmin")}
                      </summary>
                      <div className="pt-3">
                        <ActionForm
                          action={addClinicAdministratorAction}
                          hidden={{ userId: row.id }}
                        >
                          <FormSelect
                            name="clinicId"
                            label={t("clinic")}
                            options={clinics.map((clinic) => ({
                              value: clinic.id,
                              label: clinic.displayName,
                            }))}
                          />
                          <SubmitButton>{t("add")}</SubmitButton>
                        </ActionForm>
                      </div>
                    </details>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
      {totalPages > 1 ? (
        <nav aria-label={t("paginationLabel")} className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Button asChild variant="secondary">
              <Link href={pageHref(search, page - 1)}>{t("previous")}</Link>
            </Button>
          ) : (
            <span />
          )}
          <p className="text-sm text-ink-muted">{t("pageOf", { page, total: totalPages })}</p>
          {page < totalPages ? (
            <Button asChild variant="secondary">
              <Link href={pageHref(search, page + 1)}>{t("next")}</Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}
