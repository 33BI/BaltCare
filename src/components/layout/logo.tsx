import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LogoMark } from "./logo-mark";

export async function Logo() {
  const [accessibility, brand] = await Promise.all([
    getTranslations("Accessibility"),
    getTranslations("Brand"),
  ]);

  return (
    <Link
      href="/"
      aria-label={accessibility("homeLink")}
      className="group inline-flex items-center gap-2.5 leading-none"
    >
      <LogoMark className="size-10 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6" />
      <span className="flex flex-col">
        <span className="font-[family-name:var(--font-heading)] text-2xl font-extrabold tracking-tight text-navy">
          Balt<span className="text-teal-strong">Care</span>
        </span>
        <span className="mt-1 hidden text-xs text-ink-muted min-[1700px]:block sm:block lg:hidden">
          {brand("tagline")}
        </span>
      </span>
    </Link>
  );
}
