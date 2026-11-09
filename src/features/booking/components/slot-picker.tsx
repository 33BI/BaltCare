import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ServiceAvailability } from "../availability-service";
import { bookingPolicy } from "../policy";
import { formatDateTime, formatDayChip, formatTime, timeZoneLabel } from "../format";
import { localMinuteOfDay } from "../time-zone";

type SlotPickerProps = {
  availability: ServiceAvailability;
  selectedDate: string | undefined;
  dateHref: (date: string) => string;
  slotHref: (startsAtIso: string) => string;
  selectedStart?: string | undefined;
};

const visibleDays = 12;

type Period = "morning" | "afternoon" | "evening";

function periodOf(minuteOfDay: number): Period {
  if (minuteOfDay < 12 * 60) return "morning";
  return minuteOfDay < 17 * 60 ? "afternoon" : "evening";
}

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
  const activeIndex = days.findIndex((day) => day.date === activeDay.date);
  const firstDays = days.slice(0, visibleDays);
  const moreDays = days.slice(visibleDays);

  const dayLink = (day: (typeof days)[number]) => {
    const chip = formatDayChip(day.date, locale);
    const isActive = day.date === activeDay.date;
    return (
      <li key={day.date}>
        <Link
          href={dateHref(day.date)}
          aria-current={isActive ? "date" : undefined}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center rounded-control border px-2 py-1 text-sm font-semibold transition-colors",
            isActive
              ? "border-navy bg-brand text-white shadow-brand"
              : "border-line bg-surface text-navy hover:bg-mint",
          )}
        >
          <span className="text-xs capitalize opacity-90">{chip.weekday}</span>
          <span>{chip.day}</span>
        </Link>
      </li>
    );
  };

  const grouped = (["morning", "afternoon", "evening"] as const)
    .map((period) => ({
      period,
      slots: activeDay.slots.filter(
        (slot) => periodOf(localMinuteOfDay(slot.startsAt, context.timeZone)) === period,
      ),
    }))
    .filter((group) => group.slots.length > 0);

  return (
    <div className="min-w-0 space-y-5">
      <div className="min-w-0">
        <h3 className="mb-2 text-sm font-semibold text-ink">{t("date")}</h3>
        <ul className="grid grid-cols-4 gap-2">{firstDays.map(dayLink)}</ul>
        {moreDays.length > 0 ? (
          <details className="group mt-2" open={activeIndex >= visibleDays}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center rounded-control border border-dashed border-line text-sm font-semibold text-teal-strong hover:bg-mint [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">
                {t("moreDates", { count: moreDays.length })}
              </span>
              <span className="hidden group-open:inline">{t("fewerDates")}</span>
            </summary>
            <ul className="mt-2 grid grid-cols-4 gap-2">{moreDays.map(dayLink)}</ul>
          </details>
        ) : null}
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">{t("times")}</h3>
          <p className="text-sm text-ink-muted">{t("timeZone", { zone })}</p>
        </div>
        {grouped.map(({ period, slots }) => (
          <div key={period} className="space-y-2">
            <h4 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t(period)}
            </h4>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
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
                          : "border-line bg-surface text-navy hover:border-teal hover:bg-mint",
                      )}
                    >
                      {formatTime(slot.startsAt, locale, context.timeZone)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
