import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { DoctorClinicProfile } from "@/features/doctors/types";
import { formatEuroCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getServiceAvailability } from "../availability-service";
import { SlotPicker } from "./slot-picker";

type BookingPanelProps = {
  doctorSlug: string;
  clinics: DoctorClinicProfile[];
  serviceId: string | undefined;
  date: string | undefined;
};

export async function BookingPanel({ doctorSlug, clinics, serviceId, date }: BookingPanelProps) {
  const [locale, t, common] = await Promise.all([
    getLocale(),
    getTranslations("Booking.slots"),
    getTranslations("Common"),
  ]);
  const options = clinics.flatMap((clinic) =>
    clinic.services.map((service) => ({ clinic, service })),
  );
  const selected = options.find((option) => option.service.id === serviceId) ?? options[0];

  if (!selected) {
    return <p className="text-sm text-ink-muted">{t("noServices")}</p>;
  }
  const availability = await getServiceAvailability(selected.service.id);
  const base = `/doctors/${doctorSlug}?service=${selected.service.id}`;

  return (
    <div className="space-y-5">
      {options.length > 1 ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-ink">{t("service")}</h3>
          <ul className="space-y-2">
            {options.map(({ clinic, service }) => {
              const isActive = service.id === selected.service.id;
              return (
                <li key={service.id}>
                  <Link
                    href={`/doctors/${doctorSlug}?service=${service.id}`}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-control border p-3 text-sm transition-colors",
                      isActive
                        ? "border-brand bg-mint ring-2 ring-brand"
                        : "border-line bg-surface hover:bg-mint",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                        isActive ? "border-brand bg-brand" : "border-line bg-surface",
                      )}
                    >
                      {isActive ? <span className="size-2 rounded-full bg-white" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-navy">
                        {service.name} · {common(`consultationType.${service.consultationType}`)}
                      </span>
                      <span className="block text-ink-muted">{clinic.displayName}</span>
                    </span>
                    <span className="font-semibold text-navy">
                      {formatEuroCents(service.priceCents, locale)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {availability ? (
        <SlotPicker
          availability={availability}
          selectedDate={date}
          dateHref={(day) => `${base}&date=${day}`}
          slotHref={(startsAt) =>
            `/book?service=${selected.service.id}&start=${encodeURIComponent(startsAt)}`
          }
        />
      ) : (
        <p className="text-sm text-ink-muted">{t("noServices")}</p>
      )}
    </div>
  );
}
