import { notFound, redirect } from "next/navigation";
import type { Locale } from "@/i18n/routing";
import { getCurrentUser, redirectToLogin, type CurrentUser } from "@/server/auth/session";

export async function requirePlatformAdmin(
  locale: Locale,
  options: { allowWithoutTwoFactor?: boolean } = {},
): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale, "/admin");
  }
  if (user.role !== "platform_admin") {
    return notFound();
  }
  if (!user.twoFactorEnabled && !options.allowWithoutTwoFactor) {
    return redirect(`/${locale}/admin/security`);
  }
  return user;
}

export async function authorizeAdmin(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user && user.role === "platform_admin" && user.twoFactorEnabled ? user : null;
}
