export const bookingPolicy = {
  minNoticeMinutes: 120,
  maxAdvanceDays: 60,
  cancellationWindowHours: 24,
  searchHorizonDays: 21,
  nextAvailabilityDays: 14,
} as const;

export function isWithinFreeChangeWindow(
  startsAt: Date,
  now: Date,
  windowHours: number = bookingPolicy.cancellationWindowHours,
): boolean {
  return startsAt.getTime() - now.getTime() >= windowHours * 3_600_000;
}
