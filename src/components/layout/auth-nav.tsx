import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { Bell } from "lucide-react";
import { countUnread } from "@/features/notifications/notification-repository";
import { Link } from "@/i18n/navigation";
import { getCurrentUser, homePathFor } from "@/server/auth/session";

export async function AuthNav() {
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("Navigation")]);

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-control px-2 text-sm font-semibold text-navy hover:bg-mint sm:px-3"
        >
          {t("signIn")}
        </Link>
        <Button asChild className="min-h-11 px-3 text-sm sm:px-4">
          <Link href="/register">{t("register")}</Link>
        </Button>
      </div>
    );
  }

  const unread = user.role === "patient" ? await countUnread(user.id) : null;

  return (
    <div className="flex items-center gap-2">
      {unread === null ? null : (
        <Link
          href="/account/notifications"
          aria-label={`${t("bell")}: ${unread}`}
          className="press wiggle-on-hover relative inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-card transition-colors hover:bg-mint"
        >
          <Bell aria-hidden="true" className="size-5" />
          {unread > 0 ? (
            <span
              aria-hidden="true"
              className="toast-in absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-danger-solid px-1 text-[11px] font-bold text-white"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Link>
      )}
      <Link
        href={homePathFor(user.role)}
        className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-navy hover:bg-mint"
      >
        {user.role === "platform_admin"
          ? t("admin")
          : user.role === "clinic_admin"
            ? t("workspace")
            : t("account")}
      </Link>
      <SignOutButton className="min-h-11 px-4 text-sm" />
    </div>
  );
}
