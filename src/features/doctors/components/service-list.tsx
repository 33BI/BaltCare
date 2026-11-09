import { getLocale, getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { formatEuroCents } from "@/lib/money";
import type { ServiceOffering } from "../types";

export async function ServiceList({ services }: { services: ServiceOffering[] }) {
  const [locale, common] = await Promise.all([getLocale(), getTranslations("Common")]);

  return (
    <ul className="divide-y divide-line">
      {services.map((service) => (
        <li key={service.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div className="space-y-1">
            <p className="font-semibold text-ink">{service.name}</p>
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <Badge tone="mint">{common(`consultationType.${service.consultationType}`)}</Badge>
              {common("minutes", { count: service.durationMinutes })}
            </p>
          </div>
          <p className="text-lg font-semibold text-navy">
            {formatEuroCents(service.priceCents, locale)}
          </p>
        </li>
      ))}
    </ul>
  );
}
