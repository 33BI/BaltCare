import { getTranslations } from "next-intl/server";
import { countryCodes } from "@/lib/countries";

export async function SiteFooter() {
  const [footer, countries, brand] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Countries"),
    getTranslations("Brand"),
  ]);

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 md:grid-cols-2 lg:px-8">
        <div className="space-y-2">
          <p className="text-lg font-semibold text-navy">{brand("name")}</p>
          <p className="text-sm text-ink-muted">{brand("tagline")}</p>
          <p className="max-w-prose pt-2 text-sm text-ink-muted">{footer("disclaimer")}</p>
          <p className="text-sm font-semibold text-ink">{footer("emergency")}</p>
        </div>
        <div className="space-y-2 md:justify-self-end">
          <h2 className="text-sm font-semibold text-ink">{countries("heading")}</h2>
          <ul className="space-y-1 text-sm text-ink-muted">
            {countryCodes.map((code) => (
              <li key={code}>{countries(code)}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto w-full max-w-7xl px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          {footer("rights", { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  );
}
