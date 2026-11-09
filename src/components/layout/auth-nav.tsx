import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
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

  return (
    <div className="flex items-center gap-2">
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
