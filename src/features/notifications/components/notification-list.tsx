import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/features/booking/format";
import { Link } from "@/i18n/navigation";
import type { NotificationRow } from "../notification-repository";
import { isPatientType } from "../types";

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function NotificationList({ items }: { items: NotificationRow[] }) {
  const [locale, t, common] = await Promise.all([
    getLocale(),
    getTranslations("Notifications.items"),
    getTranslations("Notifications"),
  ]);

  return (
    <ul className="space-y-3">
      {items.flatMap((item) => {
        if (!isPatientType(item.type)) {
          return [];
        }
        const startsAt = text(item.payload["startsAt"]);
        const appointmentId = text(item.payload["appointmentId"]);
        const values = {
          when:
            startsAt === ""
              ? ""
              : formatDateTime(new Date(startsAt), locale, text(item.payload["timeZone"]) || "UTC"),
          doctor: text(item.payload["doctorName"]),
          clinic: text(item.payload["clinicName"]),
        };
        return [
          <li key={item.id}>
            <article className="space-y-1 rounded-card border border-line bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-navy">{t(`${item.type}.title`)}</h3>
                {item.readAt ? null : <Badge tone="mint">{common("unread")}</Badge>}
              </div>
              <p className="text-ink">{t(`${item.type}.text`, values)}</p>
              <p className="text-sm text-ink-muted">
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(item.createdAt)}
                {appointmentId === "" ? null : (
                  <>
                    {" · "}
                    <Link
                      href={`/account/appointments/${appointmentId}`}
                      className="font-semibold text-teal-strong hover:underline"
                    >
                      {common("view")}
                    </Link>
                  </>
                )}
              </p>
            </article>
          </li>,
        ];
      })}
    </ul>
  );
}
