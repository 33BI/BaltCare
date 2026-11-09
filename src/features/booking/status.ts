export const appointmentStatuses = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
] as const;

export type AppointmentStatus = (typeof appointmentStatuses)[number];

export const activeStatuses: readonly AppointmentStatus[] = ["pending", "confirmed"];

const transitions: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["cancelled", "completed", "no_show"],
  cancelled: [],
  completed: [],
  no_show: [],
};

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return transitions[from].includes(to);
}

export function isActiveStatus(status: AppointmentStatus): boolean {
  return activeStatuses.includes(status);
}

export function canRecordOutcome(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() <= now.getTime();
}
