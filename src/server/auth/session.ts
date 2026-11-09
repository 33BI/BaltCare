import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/routing";
import type { CountryCode } from "@/lib/countries";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/server/db/client";
import { session as sessionTable } from "@/server/db/schema";
import { getAuth } from "./auth";
import { isAdminSessionExpired } from "./session-policy";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "patient" | "doctor" | "clinic_admin" | "platform_admin";
  preferredLanguage: Locale;
  country: CountryCode | null;
  twoFactorEnabled: boolean;
};

const roles = ["patient", "doctor", "clinic_admin", "platform_admin"] as const;
const locales = ["en", "lv", "lt", "et"] as const;
const countries = ["LV", "LT", "EE"] as const;

function pick<Value extends string>(options: readonly Value[], value: unknown): Value | undefined {
  return options.find((option) => option === value);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const result = await getAuth().api.getSession({ headers: await headers() });
  if (!result || result.user.status === "suspended") {
    return null;
  }
  const { user } = result;
  if (user.role === "platform_admin" && isAdminSessionExpired(new Date(result.session.createdAt))) {
    await getDatabase().delete(sessionTable).where(eq(sessionTable.id, result.session.id));
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: typeof user.phone === "string" ? user.phone : null,
    role: pick(roles, user.role) ?? "patient",
    preferredLanguage: pick(locales, user.preferredLanguage) ?? "en",
    country: pick(countries, user.country) ?? null,
    twoFactorEnabled: user.twoFactorEnabled === true,
  };
}

export function redirectToLogin(locale: Locale, nextPath?: string): never {
  const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
  redirect(`/${locale}/login${query}`);
}

export function homePathFor(role: CurrentUser["role"]): string {
  if (role === "platform_admin") {
    return "/admin";
  }
  return role === "clinic_admin" ? "/clinic" : "/account";
}

export async function requirePatient(locale: Locale, nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale, nextPath);
  }
  if (user.role !== "patient") {
    return redirect(`/${locale}${homePathFor(user.role)}`);
  }
  return user;
}
