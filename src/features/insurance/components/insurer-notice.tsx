import { ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function InsurerNotice({ names }: { names: string[] }) {
  const t = await getTranslations("Insurance");

  return (
    <div className="space-y-1">
      <p className="flex flex-wrap items-center gap-2 text-sm text-ink">
        <ShieldCheck aria-hidden="true" className="size-4 text-teal-strong" />
        <span className="font-semibold">{t("declaredHeading")}</span>
      </p>
      {names.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("noneDeclared")}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={name} className="rounded-full bg-sky px-3 py-1 text-sm text-ink">
              {name}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-ink-muted">{t("disclaimer")}</p>
    </div>
  );
}
