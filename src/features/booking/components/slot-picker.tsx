import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ServiceAvailability } from "../availability-service";
import { bookingPolicy } from "../policy";
import { formatDateTime, formatDayChip, formatTime, timeZoneLabel } from "../format";

type SlotPickerProps = {
  availability: ServiceAvailability;
  selectedDate: string | undefined;
  dateHref: (date: string) => string;
  slotHref: (startsAtIso: string) => string;
  selectedStart?: string | undefined;
};

export async function SlotPicker({
  availability,
  selectedDate,
  dateHref,
  slotHref,
  selectedStart,
}: SlotPickerProps) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Booking.slots")]);
  const { context, days } = availability;
  const activeDay = days.find((day) => day.date === selectedDate) ?? days[0];

  if (!activeDay) {
    return <p className="text-ink-muted">{t("none", { days: bookingPolicy.searchHorizonDays })}</p>;
  }
  const zone = timeZoneLabel(activeDay.slots[0]?.startsAt ?? new Date(), locale, context.timeZone);

  return (
    <div className="min-w-0 space-y-4">
      <div className="min-w-0">
        <h3 className="mb-2 text-sm font-semibold text-ink">{t("date")}</h3>
        <ul className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1">
          {days.map((day) => {
            const chip = formatDayChip(day.date, locale);
            const isActive = day.date === activeDay.date;
            return (
              <li key={day.date} className="shrink-0">
                <Link
                  href={dateHref(day.date)}
                  aria-current={isActive ? "date" : undefined}
                  className={cn(
                    "flex min-h-14 min-w-20 flex-col items-center justify-center rounded-control border px-3 py-1 text-sm font-semibold transition-colors",
                    isActive
                      ? "border-navy bg-brand text-white"
                      : "border-line bg-surface text-navy hover:bg-mint",
                  )}
                >
                  <span className="capitalize">{chip.weekday}</span>
                  <span>{chip.day}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h3 className="mb-1 text-sm font-semibold text-ink">{t("times")}</h3>
        <p className="mb-2 text-sm text-ink-muted">{t("timeZone", { zone })}</p>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {activeDay.slots.map((slot) => {
            const iso = slot.startsAt.toISOString();
            const isSelected = selectedStart === iso;
            return (
              <li key={iso}>
                <Link
                  href={slotHref(iso)}
                  aria-label={formatDateTime(slot.startsAt, locale, context.timeZone)}
                  aria-current={isSelected ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-center rounded-control border text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-navy bg-brand text-white"
                      : "border-line bg-surface text-navy hover:bg-mint",
                  )}
                >
                  {formatTime(slot.startsAt, locale, context.timeZone)}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
