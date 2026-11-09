import { redirect } from "next/navigation";
import { resolveLocale } from "@/i18n/locale";
import { getCurrentUser, homePathFor, redirectToLogin } from "@/server/auth/session";

export const dynamic = "force-dynamic";

type ContinuePageProps = {
  params: Promise<{ locale: string }>;
};

export default async function ContinuePage({ params }: ContinuePageProps) {
  const locale = await resolveLocale(params);
  const user = await getCurrentUser();
  if (!user) {
    return redirectToLogin(locale);
  }
  return redirect(`/${locale}${homePathFor(user.role)}`);
}
