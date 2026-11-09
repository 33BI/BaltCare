import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Logo() {
  const [accessibility, brand] = await Promise.all([
    getTranslations("Accessibility"),
    getTranslations("Brand"),
  ]);

  return (
    <Link
      href="/"
      aria-label={accessibility("homeLink")}
      className="inline-flex flex-col leading-none"
    >
      <span className="text-2xl font-semibold tracking-tight text-navy">
        Balt<span className="text-teal">Care</span>
      </span>
      <span className="mt-1 hidden text-xs text-ink-muted sm:block">{brand("tagline")}</span>
    </Link>
  );
}
