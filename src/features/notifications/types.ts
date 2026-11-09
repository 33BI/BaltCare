export const patientNotificationTypes = [
  "booking_confirmed",
  "appointment_rescheduled",
  "appointment_cancelled_by_clinic",
  "appointment_reminder",
] as const;

export const clinicNotificationTypes = [
  "clinic_booking_received",
  "clinic_appointment_rescheduled",
  "clinic_appointment_cancelled",
  "clinic_verification_decision",
] as const;

export const accountNotificationTypes = ["account_verification", "password_reset"] as const;

export type PatientNotificationType = (typeof patientNotificationTypes)[number];
export type ClinicNotificationType = (typeof clinicNotificationTypes)[number];
export type AccountNotificationType = (typeof accountNotificationTypes)[number];
export type NotificationType =
  PatientNotificationType | ClinicNotificationType | AccountNotificationType;

export type NotificationPayload = Record<string, string | number | boolean | null>;

export type NotificationPreferences = {
  emailBookingUpdates: boolean;
  emailReminders: boolean;
};

export const defaultPreferences: NotificationPreferences = {
  emailBookingUpdates: true,
  emailReminders: true,
};

export function isPatientType(type: string): type is PatientNotificationType {
  return (patientNotificationTypes as readonly string[]).includes(type);
}

export function isAccountType(type: NotificationType): type is AccountNotificationType {
  return (accountNotificationTypes as readonly string[]).includes(type);
}

export function wantsEmail(type: NotificationType, preferences: NotificationPreferences): boolean {
  if (type === "appointment_reminder") {
    return preferences.emailReminders;
  }
  if (isPatientType(type)) {
    return preferences.emailBookingUpdates;
  }
  return true;
}

export function hasInAppChannel(type: NotificationType): boolean {
  return isPatientType(type);
}
